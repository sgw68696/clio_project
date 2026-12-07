<#
.SYNOPSIS
    Inspects and safely rotates the Calendly webhook subscription.

.DESCRIPTION
    Default mode is read-only: it authenticates with the Calendly personal
    access token, resolves the scheduling link/scope, lists existing webhook
    subscriptions, and exits without modifying anything.

    -Rotate generates a new cryptographically secure signing key, stores it in
    Supabase as CALENDLY_WEBHOOK_SIGNING_KEY, deletes the confirmed existing
    subscriptions, and creates one replacement subscription with the same
    callback URL, scope, organization, user, and both required events.

    Calendly's GET subscription response does not expose the existing signing
    key. The only supported way to guarantee the Calendly and Supabase keys
    match is this rotation workflow.

.EXAMPLE
    .\check-calendly.ps1

.EXAMPLE
    .\check-calendly.ps1 -Rotate

.NOTES
    Deploy the webhook function after changes:
      npx supabase functions deploy calendly-webhook --project-ref lemdvacgqrccjehwvvaz

    Update the secret manually only when using -SkipSupabaseSecretUpdate:
      npx supabase secrets set CALENDLY_WEBHOOK_SIGNING_KEY=<key> --project-ref lemdvacgqrccjehwvvaz
#>
[CmdletBinding()]
param(
    [string]$CallbackUrl = 'https://lemdvacgqrccjehwvvaz.supabase.co/functions/v1/calendly-webhook',
    [string]$ProjectRef = 'lemdvacgqrccjehwvvaz',
    [string]$SchedulingUrl,
    [switch]$Rotate,
    [switch]$SkipSupabaseSecretUpdate
)

$ErrorActionPreference = 'Stop'

function ConvertFrom-SecureInput($value, [ref]$pointer) {
    $pointer.Value = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($value)
    return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer.Value)
}

function Invoke-CalendlyApi([string]$method, [string]$uri, $body = $null) {
    try {
        if ($null -eq $body) {
            return Invoke-RestMethod -Method $method -Uri $uri -Headers $headers -ErrorAction Stop
        }

        $json = ConvertTo-Json -InputObject $body -Depth 8 -Compress
        return Invoke-RestMethod -Method $method -Uri $uri -Headers $headers `
            -ContentType 'application/json' -Body $json -ErrorAction Stop
    }
    catch {
        $status = 0
        $responseBody = ''
        $response = $_.Exception.Response

        if ($response) {
            try { $status = [int]$response.StatusCode } catch {}
            try {
                $stream = $response.GetResponseStream()
                if ($stream) {
                    $reader = New-Object System.IO.StreamReader($stream)
                    $responseBody = $reader.ReadToEnd()
                    $reader.Dispose()
                }
            } catch {}
        }

        if ($status -eq 401) { throw 'Calendly returned HTTP 401: PAT rejected.' }
        if ($status -eq 403) {
            if ($responseBody -match '(?i)upgrade to a paid calendly account') {
                throw 'Calendly reported a plan restriction.'
            }
            throw 'Calendly returned HTTP 403: missing permission or scope. Check this endpoint’s required permissions.'
        }
        if ($status -eq 404) { throw 'Calendly returned HTTP 404: the resource was not found.' }
        if ($status -eq 409) { throw 'Calendly returned HTTP 409: a conflicting subscription may already exist.' }
        if ($status -gt 0) { throw "Calendly returned HTTP $status." }
        throw 'Calendly request failed; network or TLS error.'
    }
}

function Get-CalendlyCollection([string]$baseUri) {
    $items = New-Object 'System.Collections.Generic.List[object]'
    $pageToken = $null

    do {
        $uri = "$baseUri&count=100"
        if ($pageToken) {
            $uri += "&page_token=$([uri]::EscapeDataString($pageToken))"
        }

        $result = Invoke-CalendlyApi 'Get' $uri
        foreach ($item in @($result.collection)) {
            if ($null -ne $item) { $items.Add($item) }
        }
        $pageToken = $result.pagination.next_page_token
    } while ($pageToken)

    return $items.ToArray()
}

function Get-CalendlyUrlKey([string]$value) {
    try {
        $uri = [Uri]$value
        if ($uri.Scheme -ne 'https' -or
            ($uri.Host -ne 'calendly.com' -and -not $uri.Host.EndsWith('.calendly.com'))) {
            return $null
        }
        return ($uri.Host.ToLowerInvariant() + $uri.AbsolutePath.TrimEnd('/')).ToLowerInvariant()
    } catch {
        return $null
    }
}

function Get-ResourceUuid([string]$value) {
    if ([string]::IsNullOrWhiteSpace($value)) { return $null }
    try {
        $uri = [Uri]$value
        $segments = $uri.AbsolutePath.TrimEnd('/').Split('/')
        $last = $segments[$segments.Length - 1]
        if ($last -match '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$') {
            return $last
        }
    } catch {}
    return $null
}

function New-CalendlySigningKey {
    $bytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($bytes)
    } finally {
        $rng.Dispose()
    }
    return [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_')
}

function Get-MatchingSubscriptions {
    param(
        $Subscriptions,
        [string]$CallbackUrl,
        [string[]]$Events
    )
    return @($Subscriptions | Where-Object {
        $_.callback_url -eq $CallbackUrl -and
        (@($_.events | Where-Object { $Events -contains $_ }).Count -gt 0)
    })
}

function New-CalendlySubscriptionBody {
    param(
        [string]$CallbackUrl,
        [string[]]$Events,
        [string]$Organization,
        [string]$Scope,
        [string]$User,
        [string]$SigningKey
    )
    $body = @{
        url = $CallbackUrl
        events = $Events
        organization = $Organization
        scope = $Scope
        signing_key = $SigningKey
    }
    if ($Scope -eq 'user') { $body.user = $User }
    return $body
}

function Invoke-SupabaseCli([string[]]$arguments) {
    $supabase = Get-Command supabase -ErrorAction SilentlyContinue
    if ($supabase) {
        & $supabase.Source @arguments
    } else {
        & npx --no-install supabase @arguments
    }
    if ($LASTEXITCODE -ne 0) {
        throw "Supabase CLI exited with code $LASTEXITCODE."
    }
}

function New-SupabaseSecretFileContent([string]$key) {
    return "CALENDLY_WEBHOOK_SIGNING_KEY=$key"
}

function Set-SupabaseSigningKeySecret([string]$key, [string]$projectRef) {
    $tempFile = [System.IO.Path]::Combine(
        [System.IO.Path]::GetTempPath(),
        ('calendly-signing-' + [Guid]::NewGuid().ToString('N') + '.env')
    )

    try {
        $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
        [System.IO.File]::WriteAllText(
            $tempFile,
            (New-SupabaseSecretFileContent $key),
            $utf8NoBom
        )
        Invoke-SupabaseCli -arguments @(
            'secrets', 'set',
            '--env-file', $tempFile,
            '--project-ref', $projectRef
        )
    } finally {
        if (Test-Path -LiteralPath $tempFile) {
            try { [System.IO.File]::Delete($tempFile) } catch {}
        }
    }
}

function Write-SubscriptionSummary($subscription) {
    $uuid = Get-ResourceUuid $subscription.uri
    Write-Host "  UUID:       $(if ($uuid) { $uuid } else { '(unknown)' })"
    Write-Host "  State:      $($subscription.state)"
    Write-Host "  Scope:      $($subscription.scope)"
    Write-Host "  Callback:   $($subscription.callback_url)"
    Write-Host "  Events:     $(@($subscription.events) -join ', ')"
    if ($subscription.user) { Write-Host "  User:       $($subscription.user)" }
    if ($subscription.organization) { Write-Host "  Org:        $($subscription.organization)" }
}

function Invoke-CalendlySubscriptionManager {
    param(
        [string]$CallbackUrl,
        [string]$ProjectRef,
        [string]$SchedulingUrl,
        [bool]$Rotate,
        [bool]$SkipSupabaseSecretUpdate
    )

    $events = @('invitee.created', 'invitee.canceled')
    $patSecure = $null
    $pat = $null
    $newSigningKey = $null
    $patPtr = [IntPtr]::Zero
    $headers = $null
    $deleteTargets = @()

    try {
        $callbackUri = [Uri]$CallbackUrl
        if ($callbackUri.Scheme -ne 'https') {
            throw 'CallbackUrl must be an HTTPS URL.'
        }

        $patSecure = Read-Host 'Calendly Personal Access Token' -AsSecureString
        $pat = ConvertFrom-SecureInput $patSecure ([ref]$patPtr)
        if ([string]::IsNullOrWhiteSpace($pat)) { throw 'PAT is required.' }
        $headers = @{ Authorization = "Bearer $pat"; Accept = 'application/json' }

        if ([string]::IsNullOrWhiteSpace($SchedulingUrl)) {
            $SchedulingUrl = Read-Host 'Enter the public Calendly scheduling link configured in your app'
        }
        $linkKey = Get-CalendlyUrlKey $SchedulingUrl
        if (-not $linkKey) { throw 'The supplied scheduling link is not a valid HTTPS Calendly URL.' }

        $me = Invoke-CalendlyApi 'Get' 'https://api.calendly.com/users/me'
        $userUri = $me.resource.uri
        $orgUri = $me.resource.current_organization
        if (-not $userUri -or -not $orgUri) {
            throw 'Could not identify the authenticated Calendly user and organization.'
        }

        $userEventsUri = 'https://api.calendly.com/event_types?user=' +
            [uri]::EscapeDataString($userUri) + '&active=true'
        $orgEventsUri = 'https://api.calendly.com/event_types?organization=' +
            [uri]::EscapeDataString($orgUri) + '&active=true'

        $userEventTypes = @(Get-CalendlyCollection $userEventsUri)
        $orgEventTypes = @(Get-CalendlyCollection $orgEventsUri)

        $ownedByUser = @($userEventTypes | Where-Object {
            (Get-CalendlyUrlKey $_.scheduling_url) -eq $linkKey
        }).Count -gt 0
        $inOrganization = @($orgEventTypes | Where-Object {
            (Get-CalendlyUrlKey $_.scheduling_url) -eq $linkKey
        }).Count -gt 0

        if (-not $ownedByUser -and -not $inOrganization) {
            throw 'The scheduling link was not found in the authenticated user or current organization event types. No changes made.'
        }

        $scope = if ($ownedByUser) { 'user' } else { 'organization' }
        Write-Host "Scheduling link ownership: $(if ($ownedByUser) { 'authenticated user' } else { 'current organization' })"
        Write-Host "Selected least-broad matching scope: $scope"
        Write-Host ''

        $orgEsc = [uri]::EscapeDataString($orgUri)
        $userEsc = [uri]::EscapeDataString($userUri)

        $userSubsUri = "https://api.calendly.com/webhook_subscriptions?organization=$orgEsc&scope=user&user=$userEsc"
        $orgSubsUri = "https://api.calendly.com/webhook_subscriptions?organization=$orgEsc&scope=organization"

        $existingSubs = @()
        $existingSubs += @(Get-CalendlyCollection $userSubsUri)
        $existingSubs += @(Get-CalendlyCollection $orgSubsUri)
        $existingSubs = @($existingSubs | Sort-Object -Property uri -Unique)

        $matching = @(Get-MatchingSubscriptions -Subscriptions $existingSubs -CallbackUrl $CallbackUrl -Events $events)

        Write-Host 'Existing webhook subscriptions:'
        if ($existingSubs.Count -eq 0) {
            Write-Host '  (none)'
        } else {
            $index = 1
            foreach ($subscription in $existingSubs) {
                $isMatch = $matching -contains $subscription
                Write-Host "[$index] $(if ($isMatch) { '(matches this callback/events)' } else { '(not used by this app)' })"
                Write-SubscriptionSummary $subscription
                $index += 1
            }
        }
        Write-Host ''

        if (-not $Rotate) {
            Write-Host 'Diagnostic mode complete. No subscriptions, secrets, or Supabase settings were modified.'
            Write-Host 'Run with -Rotate to generate a new signing key and replace the matching subscription.'
            return
        }

        if ($matching.Count -eq 0) {
            Write-Host 'No matching subscription exists. Rotation will create a new subscription.'
            $confirmation = Read-Host 'Type CREATE to continue'
            if ($confirmation -cne 'CREATE') {
                Write-Host 'Canceled. No changes made.'
                return
            }
        } else {
            Write-Host 'ROTATION WILL DELETE these matching subscriptions and create one replacement:'
            foreach ($subscription in $matching) {
                $uuid = Get-ResourceUuid $subscription.uri
                Write-Host "  - $uuid ($($subscription.scope), $($subscription.state))"
            }
            $confirmation = Read-Host 'Type ROTATE to confirm deletion and replacement'
            if ($confirmation -cne 'ROTATE') {
                Write-Host 'Canceled. No changes made.'
                return
            }
            $deleteTargets = $matching
        }

        $newSigningKey = New-CalendlySigningKey
        if ($newSigningKey.Length -lt 43) {
            throw 'Generated signing key did not meet the minimum length requirement.'
        }

        if ($SkipSupabaseSecretUpdate) {
            Write-Host ''
            Write-Host 'Generated signing key (displayed once; no automatic Supabase update requested):' -ForegroundColor Yellow
            Write-Host $newSigningKey -ForegroundColor Yellow
            $stored = Read-Host 'Update CALENDLY_WEBHOOK_SIGNING_KEY in Supabase with the exact value above, then type STORED'
            if ($stored -cne 'STORED') {
                throw 'Aborted: Supabase secret update was not confirmed. No Calendly subscription was changed.'
            }
        } else {
            Write-Host 'Updating Supabase secret CALENDLY_WEBHOOK_SIGNING_KEY...'
            Set-SupabaseSigningKeySecret $newSigningKey $ProjectRef
            Write-Host 'Supabase secret updated.'
        }

        foreach ($target in $deleteTargets) {
            $uuid = Get-ResourceUuid $target.uri
            if (-not $uuid) {
                throw 'Refusing to delete a subscription with an unrecognized URI.'
            }
            Invoke-CalendlyApi 'Delete' "https://api.calendly.com/webhook_subscriptions/$([uri]::EscapeDataString($uuid))" | Out-Null
            Write-Host "Deleted subscription $uuid."
        }

        $requestBody = New-CalendlySubscriptionBody `
            -CallbackUrl $CallbackUrl `
            -Events $events `
            -Organization $orgUri `
            -Scope $scope `
            -User $userUri `
            -SigningKey $newSigningKey

        Write-Host 'Creating replacement subscription...'
        $created = Invoke-CalendlyApi 'Post' 'https://api.calendly.com/webhook_subscriptions' $requestBody
        $createdSub = $created.resource
        $createdUuid = Get-ResourceUuid $createdSub.uri
        if (-not $createdUuid) {
            throw 'Calendly created a subscription but did not return a recognized UUID.'
        }

        Start-Sleep -Seconds 1
        $verified = (Invoke-CalendlyApi 'Get' "https://api.calendly.com/webhook_subscriptions/$([uri]::EscapeDataString($createdUuid))").resource

        if ($verified.callback_url -ne $CallbackUrl) {
            throw 'Verification failed: callback URL does not match.'
        }
        if ($verified.scope -ne $scope) {
            throw 'Verification failed: scope does not match.'
        }
        foreach ($requiredEvent in $events) {
            if (@($verified.events) -notcontains $requiredEvent) {
                throw "Verification failed: missing event $requiredEvent."
            }
        }
        if ($verified.state -ne 'active') {
            throw "Verification failed: subscription state is '$($verified.state)', not 'active'."
        }
        if ($scope -eq 'user' -and $verified.user -ne $userUri) {
            throw 'Verification failed: user URI does not match.'
        }

        Write-Host ''
        Write-Host 'Rotation complete.'
        Write-Host "  UUID:     $createdUuid"
        Write-Host "  State:    $($verified.state)"
        Write-Host "  Callback: $($verified.callback_url)"
        Write-Host "  Events:   $(@($verified.events) -join ', ')"
        Write-Host "  Scope:    $($verified.scope)"
        Write-Host '  Signing key: stored in Supabase and passed to Calendly without transformation.'
        Write-Host '  Note: Calendly does not expose signing keys through GET, so equality cannot be read back.'
        Write-Host '  Send a fresh booking and cancellation to confirm both return HTTP 200.'
    }
    finally {
        if ($patPtr -ne [IntPtr]::Zero) {
            [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($patPtr)
        }
        $pat = $null
        $newSigningKey = $null
        $headers = $null
        $patSecure = $null
    }
}

if ($MyInvocation.InvocationName -ne '.') {
    try {
        Invoke-CalendlySubscriptionManager `
            -CallbackUrl $CallbackUrl `
            -ProjectRef $ProjectRef `
            -SchedulingUrl $SchedulingUrl `
            -Rotate $Rotate.IsPresent `
            -SkipSupabaseSecretUpdate $SkipSupabaseSecretUpdate.IsPresent
    }
    catch {
        Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
        exit 1
    }
}
