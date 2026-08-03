import { publish } from 'gh-pages';
import { zipSync, type Zippable } from 'fflate';
import path from 'path';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import { name, version } from '../package.json';

const collectFiles = (
  directory: string,
  prefix = '',
  files: Zippable = {},
): Zippable => {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const sourcePath = path.join(directory, entry.name);
    const archivePath = path.posix.join(prefix, entry.name);

    if (entry.isDirectory()) {
      collectFiles(sourcePath, archivePath, files);
    } else if (entry.isFile()) {
      files[archivePath] = readFileSync(sourcePath);
    }
  }

  return files;
};

export const main = async (source: string, dist: string) => {
  mkdirSync(dist, { recursive: true });
  const archivePath = path.resolve(dist, `${name}-v${version}.zip`);
  const archive = zipSync(collectFiles(source), { level: 9 });
  writeFileSync(archivePath, archive);
  console.log(`${archive.byteLength} total bytes`);

  await new Promise<void>((resolve, reject) => {
    void publish(dist, { branch: 'archives', add: true }, (error) => {
      if (error) reject(error);
      else resolve();
    });
  });
  console.log('Published');
};

if (require.main === module) {
  void main(
    path.resolve(__dirname, '../.output/chrome-mv3'),
    path.resolve(__dirname, '../zip'),
  ).catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
