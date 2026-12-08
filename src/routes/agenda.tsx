import { lazy } from 'react'
import { createRoute } from '@tanstack/react-router'
import { rootRoute } from './root'

const Agenda = lazy(() => import('../pages/Agenda'))

export const agendaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/agenda',
  component: Agenda
})

// Link corto que el equipo pega en el chat: /a/<codigo> abre la misma agenda y
// el código identifica al lead (lo resuelve get_lead_prefill en la función cal).
export const agendaCortaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/a/$codigo',
  component: Agenda
})
