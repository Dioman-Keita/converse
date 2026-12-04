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

if (source.includes(patchedBlock)) process.exit(0)
if (!source.includes(oldBlock)) {
  throw new Error('Expo CLI tar extraction code changed; review this compatibility patch')
}

fs.writeFileSync(sourcePath, source.replace(oldBlock, patchedBlock))
