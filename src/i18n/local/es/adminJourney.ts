const es = {
  'adminJourney.title': 'Proceso',
  'adminJourney.subtitle':
    'Avanza cada caso por el Proceso del Genie. Cada acción registra una etapa y una hora.',
  'adminJourney.searchPlaceholder': 'Buscar clientes, servicios...',
  'adminJourney.loading': 'Cargando casos...',
  'adminJourney.error': 'No se pudieron cargar los casos.',
  'adminJourney.empty': 'Todavía no hay casos.',
  'adminJourney.noMatch': 'Ningún caso coincide con tu búsqueda.',
  'adminJourney.refresh': 'Actualizar',
  'adminJourney.close': 'Cerrar',

  'adminJourney.col.client': 'Cliente',
  'adminJourney.col.service': 'Servicio',
  'adminJourney.col.matter': 'Caso',
  'adminJourney.col.status': 'Etapa más lejana',
  'adminJourney.col.created': 'Creado',
  'adminJourney.col.actions': 'Acciones',

  'adminJourney.filter.all': 'Todos',
  'adminJourney.filter.none': 'Sin iniciar',

  'adminJourney.action.open': 'Abrir',
  'adminJourney.action.selectHint': 'Selecciona un caso para ver sus acciones.',
  'adminJourney.panel.resize': 'Ajustar el tamaño del panel de acciones',
  'adminJourney.fw001.label': 'FW-001 gratuita',
  'adminJourney.fw001.pending': 'El cliente aún no ha respondido',
  'adminJourney.fw001.requested': 'Solicitada',
  'adminJourney.fw001.declined': 'Rechazada',
  'adminJourney.documentPrep.title': 'Lista de preparación de documentos',
  'adminJourney.documentPrep.body': 'Usa la elección del cliente sobre el FW-001 al preparar este caso.',
  'adminJourney.documentPrep.fw001.requested': 'Prepara la solicitud FW-001 sin costo adicional.',
  'adminJourney.documentPrep.fw001.declined': 'El cliente rechazó la solicitud gratuita.',
  'adminJourney.documentPrep.fw001.pending': 'Esperando la elección del cliente.',
  'adminJourney.documentPrep.fw001.status': 'Solicitada',
  'adminJourney.detail.back': 'Volver al proceso',
  'adminJourney.detail.notFound': 'No se encontró el caso.',
  'adminJourney.detail.eyebrow': 'Caso del cliente',
  'adminJourney.detail.currentStage': 'Etapa actual',
  'adminJourney.detail.actionsTitle': 'Acciones del caso',
  'adminJourney.detail.actionsSubtitle': 'Administra el intake, la información pendiente y el progreso del caso.',

  'adminJourney.send.title': 'Enviar el enlace de intake',
  'adminJourney.send.body':
    'Envía al cliente el enlace del cuestionario de intake. El cliente lo responde desde su portal.',
  'adminJourney.send.label': 'Enlace del cuestionario de intake',
  'adminJourney.send.placeholder': 'Pega el enlace del cuestionario',
  'adminJourney.send.hint':
    'Las respuestas se quedan en el sistema del cuestionario. Nosotros registramos que se alcanzó la etapa.',
  'adminJourney.send.cta': 'Enviar enlace de intake',
  'adminJourney.send.correct': 'Guardar nuevo enlace',
  'adminJourney.send.remove': 'Eliminar enlace',
  'adminJourney.send.clientSubmitted': 'El cliente marcó esto como completado el {{when}}.',
  'adminJourney.send.sentTitle': 'El cliente puede abrir este enlace',
  'adminJourney.send.withdrawnTitle': 'No hay ningún enlace activo',
  'adminJourney.send.withdrawnBody':
    'Este enlace se envió y luego se retiró, así que el cliente no puede abrirlo. Envía uno nuevo cuando estés listo.',
  'adminJourney.send.invalidStored':
    'El enlace guardado no es una URL https válida, por lo que no se muestra. Borra el campo de arriba y envía un enlace nuevo para reemplazarlo.',
  'adminJourney.send.sentAt': 'Enviado el {{when}} por {{by}}',
  'adminJourney.send.unknownStaff': 'el equipo',
  'adminJourney.send.noEmail':
    'Enviar el enlace no envía un correo al cliente. Lo verá en su panel y en su página de journey.',

  'adminJourney.missing.title': 'Información pendiente',
  'adminJourney.missing.body': 'Anota lo que el cliente aún debe enviar. Lo verá en su portal.',
  'adminJourney.missing.placeholder': 'ej. Copia de identificación',
  'adminJourney.missing.add': 'Agregar solicitud',
  'adminJourney.missing.empty': 'No hay solicitudes pendientes.',
  'adminJourney.missing.markReceived': 'Marcar recibido',
  'adminJourney.missing.remove': 'Quitar',
  'adminJourney.missing.responded': 'Cliente respondió',
  'adminJourney.missing.waiting': 'Esperando al cliente',
  'adminJourney.missing.responseTitle': 'Respuesta del cliente',
  'adminJourney.missing.responseItem': 'Información solicitada',
  'adminJourney.missing.responseSubmittedAt': 'Enviado',
  'adminJourney.missing.responseUnavailable': 'No hay texto de respuesta disponible para esta solicitud.',
  'adminJourney.missing.viewResponse': 'Ver la respuesta del cliente para {{item}}',
  'adminJourney.missing.historyButton': 'Historial de solicitudes',
  'adminJourney.missing.historyTitle': 'Historial de solicitudes de información',
  'adminJourney.missing.historyEmpty': 'No se han registrado solicitudes de información.',
  'adminJourney.missing.requestedAt': 'Solicitado',
  'adminJourney.missing.adminNote': 'Nota del administrador',
  'adminJourney.missing.noClientResponse': 'No se ha registrado una respuesta del cliente.',
  'adminJourney.missing.status.pending': 'Esperando al cliente',
  'adminJourney.missing.status.submitted': 'El cliente respondió',
  'adminJourney.missing.status.received': 'Recibido',

  'adminJourney.stages.title': 'Registrar una etapa',
  'adminJourney.stages.body':
    'Marca una etapa como alcanzada cuando ya hayas hecho ese trabajo. Cada una queda sellada con tu nombre y la hora.',
  'adminJourney.stages.next': 'Siguiente',
  'adminJourney.stages.any': 'También disponible',
  'adminJourney.stages.allDone': 'Todas las etapas están registradas. No queda nada por marcar.',
  'adminJourney.stages.anyOrder':
    'Puedes registrar cualquier etapa, no solo la siguiente — los casos simples suelen saltarse pasos.',

  'adminJourney.history.title': 'Historial de etapas',
  'adminJourney.history.empty': 'Todavía no hay etapas registradas.',
  'adminJourney.history.recorded': 'Etapa alcanzada',
  'adminJourney.confirm.title': 'Confirmar cambio de etapa',
  'adminJourney.confirm.advanceTo': '¿Establecer a este cliente en {{stage}}?',
  'adminJourney.confirm.hint':
    'Esto registra la etapa y actualiza lo que el cliente ve en su recorrido.',
  'adminJourney.confirm.irreversible':
    'Esta acción no se puede deshacer. La etapa se escribe en un registro que solo admite adiciones, por lo que un clic incorrecto no se puede revertir desde esta pantalla.',
  'adminJourney.confirm.cancel': 'Cancelar',
  'adminJourney.confirm.confirm': 'Sí, registrar',
  'adminJourney.history.by': 'por',

  'adminJourney.matterType.title': 'Tipo de caso',
  'adminJourney.matterType.body':
    'Las compras empiezan como "Servicio comprado". Cambia esto al área de práctica cuando la conozcas: edita el caso existente y no crea uno nuevo.',
  'adminJourney.matterType.save': 'Guardar',

  'adminJourney.done.stage': 'Etapa registrada.',
  'adminJourney.done.link_removed':
    'Enlace de intake eliminado. El cliente ya no puede abrirlo.',
  'adminJourney.done.link_corrected':
    'Enlace de intake actualizado. El cliente ahora abre el enlace nuevo.',
  'adminJourney.done.matter_type': 'Tipo de caso guardado.',
  'adminJourney.done.missing_added': 'Solicitud agregada.',
  'adminJourney.done.missing_received': 'Marcado como recibido.',
  'adminJourney.done.missing_removed': 'Solicitud eliminada.',

  'adminJourney.locked':
    'Los correos al cliente aún no están conectados. Registrar una etapa no le envía un correo.',
  'adminJourney.saving': 'Guardando...',

  'adminEscalations.title': 'Cola de escalaciones',
  'adminEscalations.subtitle':
    'Conversaciones marcadas para revisión del equipo de soporte humano.',
  'adminEscalations.loading': 'Cargando escalaciones...',
  'adminEscalations.empty': 'No hay conversaciones escaladas en este momento.',
  'adminEscalations.error': 'No se pudieron cargar las escalaciones.',
  'adminEscalations.noService': 'Sin caso vinculado',
  'adminEscalations.reason.userRequested': 'El cliente pidió hablar con una persona',
  'adminEscalations.reason.modelFlagged': 'El asistente sugirió contactar a un humano',
  'adminEscalations.reason.default': 'Escalada',
  'adminEscalations.viewTranscript': 'Ver transcripción',
  'adminEscalations.markClosed': 'Marcar como cerrada',
  'adminEscalations.confirmTitle': '¿Cerrar esta conversación?',
  'adminEscalations.confirmBody':
    'Esto la quita de la cola de escalaciones.',
  'adminEscalations.confirm': 'Sí, cerrarla',
  'adminEscalations.cancel': 'Cancelar',
  'adminEscalations.closeFailed': 'No se pudo cerrar esta conversación.',
};

export default es;
