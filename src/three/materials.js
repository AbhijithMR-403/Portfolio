import { AdditiveBlending, MeshPhysicalMaterial, MeshStandardMaterial, LineBasicMaterial } from 'three'

export const ceramic = new MeshPhysicalMaterial({ color: '#f1f2f1', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 })
export const graphite = new MeshPhysicalMaterial({ color: '#23282e', roughness: 0.48, metalness: 0.25, clearcoat: 0.25, clearcoatRoughness: 0.5 })
export const cavity = new MeshStandardMaterial({ color: '#0c0e10', roughness: 0.9 })
export const metal = new MeshStandardMaterial({ color: '#dfe2e4', roughness: 0.22, metalness: 1, envMapIntensity: 1.25 })
export const signal = new MeshPhysicalMaterial({ color: '#ff4d00', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 })
export const glass = new MeshPhysicalMaterial({ color: '#8b98a3', roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false })
// Reflections only, laid over the tinted glass so highlights stay bright.
export const sheen = new MeshPhysicalMaterial({ color: '#000000', roughness: 0.02, transparent: true, blending: AdditiveBlending, depthWrite: false, envMapIntensity: 1.6 })
export const slot = new LineBasicMaterial({ color: '#14171b', transparent: true, opacity: 0.45 })
export const beacon = new MeshStandardMaterial({ color: '#8c1d18', emissive: '#ff1408', emissiveIntensity: 0, roughness: 0.35 })
export const plan = new LineBasicMaterial({ color: '#14171b', transparent: true, opacity: 0 })
