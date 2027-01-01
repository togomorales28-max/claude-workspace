import type { ComponentType } from 'react'
import { MaryMopDemo } from '../demos/MaryMopDemo'
import { RojoDemo } from '../demos/RojoDemo'
import { TurnexDemo } from '../demos/TurnexDemo'
import { VictoriaDemo } from '../demos/VictoriaDemo'

export type ProjectId = 'victorias-salon' | 'rojo-iron-works' | 'turnex' | 'mary-mop'

export interface Project {
  id: ProjectId
  name: string
  category: string
  /** Cambia a '' cuando el proyecto esté publicado y puedas mostrarlo como trabajo real. */
  status: string
  summary: string
  detail: string
  tryIt: string
  bg: string
  ink: string
  Demo: ComponentType
  phone?: boolean
}

export const projects: Project[] = [
  {
    id: 'victorias-salon', name: 'Victoria’s Salon', category: 'Diseño web para salón de belleza', status: 'Concepto',
    summary: 'Un sitio con la calma de un buen salón: color propio, letra con carácter y la cita siempre a la mano.',
    detail: 'El nombre ocupa todo el ancho, como un rótulo en la vitrina. Los servicios se exploran por tipo y cada uno dice cuánto dura, que es lo primero que pregunta quien va a reservar.',
    tryIt: 'Cambia entre Color, Corte y Peinado, y elige un servicio.',
    bg: '#E9BDB7', ink: '#3d0f1b', Demo: VictoriaDemo,
  },
  {
    id: 'rojo-iron-works', name: 'Rojo Iron Works', category: 'Sitio web para herrería', status: 'Concepto',
    summary: 'Hierro, muro y sol. Una página pesada y directa donde el cliente arma su portón antes de pedir precio.',
    detail: 'En una herrería casi todo es a la medida, y explicar por teléfono lo que uno imagina cuesta trabajo. El configurador convierte la idea en un dibujo que el taller puede cotizar.',
    tryIt: 'Combina estilo, acabado y remate del portón.',
    bg: '#b3241f', ink: '#EDE6DC', Demo: RojoDemo,
  },
  {
    id: 'turnex', name: 'Turnex', category: 'Microapp de reservas para barberías', status: 'Demo',
    summary: 'Tomar turno en una sola pantalla. Sin cuenta, sin descargar nada, con el pulgar.',
    detail: 'Servicio, barbero y hora caben en la misma vista. Al confirmar, la hora ocupa media pantalla: nadie tiene que buscarla después entre sus mensajes.',
    tryIt: 'Elige barbero y hora, y toma tu turno.',
    bg: '#E8FF3A', ink: '#101113', Demo: TurnexDemo, phone: true,
  },
  {
    id: 'mary-mop', name: 'Mary’Mop', category: 'Catálogo digital de productos de limpieza', status: 'Concepto',
    summary: 'Un catálogo que da gusto abrir. Cada producto tiene su color y el pedido se arma mientras lo recorres.',
    detail: 'Pensado para quien compra seguido y ya sabe lo que busca: categorías cortas, producto grande y cantidades que se ajustan sin salir de la lista.',
    tryIt: 'Filtra por categoría y arma un pedido.',
    bg: '#0B7D6F', ink: '#ffffff', Demo: MaryMopDemo,
  },
]
