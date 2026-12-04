const fs = require('node:fs')
const path = require('node:path')

const expoRoot = path.dirname(require.resolve('expo/package.json'))
const cliRoot = path.join(expoRoot, 'node_modules', '@expo', 'cli')
const cliPackage = require(path.join(cliRoot, 'package.json'))

if (cliPackage.version !== '54.0.28') {
  throw new Error(`Expected Expo CLI 54.0.28, received ${cliPackage.version}`)
}

const sourcePath = path.join(cliRoot, 'build', 'src', 'utils', 'npm.js')
const source = fs.readFileSync(sourcePath, 'utf8')
const oldBlock = `    await pipeline(stream, transformStream, (0, _tar().extract)({
        cwd,
        filter,
        onentry: (0, _createFileTransform.createEntryResolver)(name),
        strip: strip ?? 1
    }, fileList));`
const patchedBlock = `    const transfer = pipeline(stream, transformStream);
    await (0, _tar().extract)({
        input: transformStream,
        cwd,
        filter,
        onentry: (0, _createFileTransform.createEntryResolver)(name),
        strip: strip ?? 1
    }, fileList);
    await transfer;`

if (source.includes(oldBlock)) {
  fs.writeFileSync(sourcePath, source.replace(oldBlock, patchedBlock))
} else if (!source.includes(patchedBlock)) {
  throw new Error(
    'Expo CLI tar extraction code changed; review this compatibility patch',
  )
}

const metroPackagePath = require.resolve('metro/package.json')
const metroPackage = require(metroPackagePath)
if (metroPackage.version !== '0.83.3') {
  throw new Error(`Expected Metro 0.83.3, received ${metroPackage.version}`)
}

const metroSourcePath = path.join(
  path.dirname(metroPackagePath),
  'src',
  'Assets.js',
)
const metroSource = fs.readFileSync(metroSourcePath, 'utf8')
const oldImport =
  'var _imageSize = _interopRequireDefault(require("image-size"));'
const patchedImport = `${oldImport}\nvar _imageSizeFromFile = require("image-size/fromFile");`
const oldCall =
  '  const dimensions = isImage ? (0, _imageSize.default)(isImageInput) : null;'
const patchedCall = `  const dimensions = isImage
    ? Buffer.isBuffer(isImageInput)
      ? (0, _imageSize.default)(isImageInput)
      : await (0, _imageSizeFromFile.imageSizeFromFile)(isImageInput)
    : null;`

let patchedMetroSource = metroSource
if (patchedMetroSource.includes(oldImport)) {
  patchedMetroSource = patchedMetroSource.replace(oldImport, patchedImport)
} else if (!patchedMetroSource.includes(patchedImport)) {
  throw new Error(
    'Metro image-size import changed; review this compatibility patch',
  )
}

if (patchedMetroSource.includes(oldCall)) {
  patchedMetroSource = patchedMetroSource.replace(oldCall, patchedCall)
} else if (!patchedMetroSource.includes(patchedCall)) {
  throw new Error(
    'Metro image-size call changed; review this compatibility patch',
  )
}

if (patchedMetroSource !== metroSource) {
  fs.writeFileSync(metroSourcePath, patchedMetroSource)
}
