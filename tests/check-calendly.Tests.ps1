$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$scriptPath = Join-Path (Split-Path -Parent $here) 'check-calendly.ps1'
. $scriptPath

$callbackUrl = 'https://lemdvacgqrccjehwvvaz.supabase.co/functions/v1/calendly-webhook'
$userUri = 'https://api.calendly.com/users/33333333-3333-3333-3333-333333333333'
$orgUri = 'https://api.calendly.com/organizations/55555555-5555-5555-5555-555555555555'
$oldUuid = '66666666-6666-6666-6666-666666666666'
$newUuid = '77777777-7777-7777-7777-777777777777'

function New-TestSubscription([string]$uuid, [string]$state = 'active') {
    return [pscustomobject]@{
        uri = "https://api.calendly.com/webhook_subscriptions/$uuid"
        callback_url = $callbackUrl
        events = @('invitee.created', 'invitee.canceled')
        scope = 'user'
        state = $state
        user = $userUri
        organization = $orgUri
    }
}

Describe 'Calendly signing key generation and secret formatting' {
    It 'generates a URL-safe 32-byte key' {
        $key = New-CalendlySigningKey

        $key.Length | Should Be 43
        ($key -match '^[A-Za-z0-9_-]{43}$') | Should Be $true
        $key.Contains('=') | Should Be $false
        $key.Contains('+') | Should Be $false
        $key.Contains('/') | Should Be $false
    }

    It 'generates a different key each time' {
        (New-CalendlySigningKey) | Should Not Be (New-CalendlySigningKey)
    }

    It 'writes the Supabase env value without quotes, extra whitespace, or newline' {
        $key = 'Abcdefghijklmnopqrstuvwxyz0123456789_-ABCDE'
        $content = New-SupabaseSecretFileContent $key

        ($content -ceq "CALENDLY_WEBHOOK_SIGNING_KEY=$key") | Should Be $true
        $content.Contains('"') | Should Be $false
        $content.Contains("'") | Should Be $false
        $content.Contains("`r") | Should Be $false
        $content.Contains("`n") | Should Be $false
    }
}

Describe 'Calendly subscription selection and request body' {
    BeforeEach {
        Mock Write-Host {}
    }

    It 'selects only subscriptions matching the callback and at least one event' {
        $matching = New-TestSubscription $oldUuid
        $wrongCallback = New-TestSubscription '88888888-8888-8888-8888-888888888888'
        $wrongCallback.callback_url = 'https://example.test/other'
        $wrongEvents = New-TestSubscription '99999999-9999-9999-9999-999999999999'
        $wrongEvents.events = @('event_type.created')

        $result = @(Get-MatchingSubscriptions -Subscriptions @($matching, $wrongCallback, $wrongEvents) -CallbackUrl $callbackUrl -Events @('invitee.created', 'invitee.canceled'))

        $result.Count | Should Be 1
        ($result[0].uri -eq $matching.uri) | Should Be $true
    }

    It 'uses the exact signing key, callback, events, and user scope in the create request' {
        $key = New-CalendlySigningKey
        $body = New-CalendlySubscriptionBody -CallbackUrl $callbackUrl `
            -Events @('invitee.created', 'invitee.canceled') `
            -Organization $orgUri -Scope 'user' -User $userUri -SigningKey $key

        ([string]::Equals($body.signing_key, $key, [StringComparison]::Ordinal)) | Should Be $true
        ($body.url -eq $callbackUrl) | Should Be $true
        ($body.organization -eq $orgUri) | Should Be $true
        ($body.scope -eq 'user') | Should Be $true
        ($body.user -eq $userUri) | Should Be $true
        (@($body.events).Count) | Should Be 2
        (@($body.events) -contains 'invitee.created') | Should Be $true
        (@($body.events) -contains 'invitee.canceled') | Should Be $true
    }

    It 'does not send a user field for organization scope' {
        $body = New-CalendlySubscriptionBody -CallbackUrl $callbackUrl `
            -Events @('invitee.created') -Organization $orgUri -Scope 'organization' `
            -User $userUri -SigningKey 'test-key'

        $body.ContainsKey('user') | Should Be $false
    }
}

Describe 'Calendly subscription manager workflow' {
    BeforeEach {
        $script:deletedUris = @()
        $script:createdBodies = @()
        $script:updatedKey = $null
        $script:existingSub = New-TestSubscription $oldUuid
        $script:newSub = New-TestSubscription $newUuid

        Mock Write-Host {}
        Mock Start-Sleep {}
        Mock Read-Host {
            switch -Wildcard ($Prompt) {
                '*Personal Access Token*' { return (ConvertTo-SecureString 'test-pat' -AsPlainText -Force) }
                '*scheduling link*' { return 'https://calendly.com/acme/consult' }
                '*ROTATE*' { return 'ROTATE' }
                '*CREATE*' { return 'CREATE' }
                '*STORED*' { return 'STORED' }
                default { return '' }
            }
        }
        Mock Invoke-CalendlyApi {
            $requestMethod = $method
            $requestUri = $uri

            if ($requestUri -eq 'https://api.calendly.com/users/me') {
                return [pscustomobject]@{
                    resource = [pscustomobject]@{
                        uri = $userUri
                        current_organization = $orgUri
                    }
                }
            }
            if ($requestUri -like 'https://api.calendly.com/event_types?user=*') {
                return [pscustomobject]@{
                    collection = @([pscustomobject]@{ scheduling_url = 'https://calendly.com/acme/consult' })
                    pagination = [pscustomobject]@{ next_page_token = $null }
                }
            }
            if ($requestUri -like 'https://api.calendly.com/event_types?organization=*') {
                return [pscustomobject]@{
                    collection = @()
                    pagination = [pscustomobject]@{ next_page_token = $null }
                }
            }
            if ($requestUri -like 'https://api.calendly.com/webhook_subscriptions?*scope=user*') {
                return [pscustomobject]@{
                    collection = @($script:existingSub)
                    pagination = [pscustomobject]@{ next_page_token = $null }
                }
            }
            if ($requestUri -like 'https://api.calendly.com/webhook_subscriptions?*scope=organization*') {
                return [pscustomobject]@{
                    collection = @()
                    pagination = [pscustomobject]@{ next_page_token = $null }
                }
            }
            if ($requestMethod -eq 'Delete') {
                $script:deletedUris += $requestUri
                return $null
            }
            if ($requestMethod -eq 'Post') {
                $script:createdBodies += $body
                return [pscustomobject]@{ resource = $script:newSub }
            }
            if ($requestMethod -eq 'Get' -and $requestUri -like "*/webhook_subscriptions/$newUuid") {
                return [pscustomobject]@{ resource = $script:newSub }
            }

            throw "Unexpected Calendly request: $requestMethod $requestUri"
        }
        Mock Set-SupabaseSigningKeySecret {
            $script:updatedKey = $key
        }
    }

    It 'diagnostic mode makes no subscription or secret modifications' {
        Invoke-CalendlySubscriptionManager `
            -CallbackUrl $callbackUrl `
            -ProjectRef 'test-project' `
            -SchedulingUrl 'https://calendly.com/acme/consult' `
            -Rotate $false `
            -SkipSupabaseSecretUpdate $false

        $script:deletedUris.Count | Should Be 0
        $script:createdBodies.Count | Should Be 0
        ([string]::IsNullOrEmpty($script:updatedKey)) | Should Be $true
    }

    It 'rotation deletes the old subscription and creates one replacement with the same key' {
        Invoke-CalendlySubscriptionManager `
            -CallbackUrl $callbackUrl `
            -ProjectRef 'test-project' `
            -SchedulingUrl 'https://calendly.com/acme/consult' `
            -Rotate $true `
            -SkipSupabaseSecretUpdate $false

        $script:deletedUris.Count | Should Be 1
        ($script:deletedUris[0] -eq "https://api.calendly.com/webhook_subscriptions/$oldUuid") | Should Be $true

        $script:createdBodies.Count | Should Be 1
        ([string]::Equals($script:createdBodies[0].signing_key, $script:updatedKey, [StringComparison]::Ordinal)) | Should Be $true
        ($script:createdBodies[0].url -eq $callbackUrl) | Should Be $true
        ($script:createdBodies[0].scope -eq 'user') | Should Be $true
        ($script:createdBodies[0].user -eq $userUri) | Should Be $true
        ($script:createdBodies[0].organization -eq $orgUri) | Should Be $true
        (@($script:createdBodies[0].events).Count) | Should Be 2
        (@($script:createdBodies[0].events) -contains 'invitee.created') | Should Be $true
        (@($script:createdBodies[0].events) -contains 'invitee.canceled') | Should Be $true
    }

    It 'rotation does nothing when the administrator does not confirm' {
        Mock Read-Host {
            switch -Wildcard ($Prompt) {
                '*Personal Access Token*' { return (ConvertTo-SecureString 'test-pat' -AsPlainText -Force) }
                '*scheduling link*' { return 'https://calendly.com/acme/consult' }
                default { return 'NO' }
            }
        }

        Invoke-CalendlySubscriptionManager `
            -CallbackUrl $callbackUrl `
            -ProjectRef 'test-project' `
            -SchedulingUrl 'https://calendly.com/acme/consult' `
            -Rotate $true `
            -SkipSupabaseSecretUpdate $false

        $script:deletedUris.Count | Should Be 0
        $script:createdBodies.Count | Should Be 0
        ([string]::IsNullOrEmpty($script:updatedKey)) | Should Be $true
    }
}
