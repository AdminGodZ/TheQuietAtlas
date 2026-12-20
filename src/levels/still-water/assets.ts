import { finishMaterial } from './finishes'
import assetUrl from '../../assets/still-water/boathouse.glb?url'
import { loadModels } from '../../world/models'
export { replace, type Models } from '../../world/models'
export const fetchModels = () => loadModels(assetUrl, finishMaterial)
