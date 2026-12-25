import { volume, dome, keepOutside } from '../../world/clearance.ts'
import site from './layout.json' with { type: 'json' }
export const cameraClearance = () =>
  keepOutside([
    volume(0, 1.041, -1, 8.611, 2.493, 8.379),
    dome(0, 5.03, -1.071, 4.367),
    volume(0, 5.09, 2.93, 5.76, 3.71, 2.971),
    volume(0, 8.98, -1.07, 5.83, 2.193, 4.663),
    volume(0, 10.551, -1.07, 6.784, 1.278, 5.381),
    volume(0, 11.968, -1.07, 4.93, 2.274, 4.014),
    volume(0, 13.72, -1.07, 0.499, 1.617, 0.5),
    ...site.lanterns.places.map(({ at }) => dome(at[0]!, at[1]!, at[2]!, 1.02)),
    volume(4.339, 2.893, 3.839, 2.434, 1.884, 1.226),
    volume(4.33, 2.146, 7.313, 3.192, 4.077, 0.569),
    volume(7.324, 1.271, 6.77, 4.019, 1.989, 1.636),
    ...site.baths.map(({ center, rx, rz }) =>
      volume(
        center[0]!,
        center[1]! * 0.5,
        center[2]!,
        2 * rx + 0.328,
        center[1]! + 0.631,
        2 * rz + 0.328,
      ),
    ),
    ...site.family.map(({ at, size }) => dome(at[0]!, at[1]! + 0.418 * size, at[2]!, size * 0.993)),
    dome(-5.041, 4.41, -0.886, 1.14),
    dome(-6.161, 5.237, -0.21, 0.947),
    dome(-7.194, 6.52, 0.332, 1.204),
    dome(5.494, 7.63, -1.07, 1.14),
    dome(7.334, 7.646, -1.07, 1.14),
    dome(8.247, 6.098, -1.07, 1.011),
    volume(5.866, 4.184, -1.146, 4.234, 1.877, 1.437),
  ])
