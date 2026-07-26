/* eslint-disable no-console */
import { publish } from 'gh-pages';
import archiver from 'archiver';
import path from 'path';
import { createWriteStream, mkdirSync } from 'fs';
import { name, version } from '../package.json';

export const main = async (source: string, dist: string) => {
  mkdirSync(dist, { recursive: true });
  const output = createWriteStream(
    path.resolve(dist, `${name}-v${version}.zip`),
  );
  const archive = archiver('zip');
  archive.pipe(output);
  archive.directory(source, false);

  archive.on('warning', (err) => console.warn(err));
  archive.on('error', (err) => {
    throw err;
  });

  await new Promise<void>((resolve) => {
    output.on('close', () => {
      console.log(`${archive.pointer()} total bytes`);
      console.log(
        'archiver has been finalized and the output file descriptor has closed.',
      );
      resolve();
    });
    archive.finalize();
  });

  publish(dist, { branch: 'archives', add: true }, (err) => {
    if (err) console.error(err);
    else console.log('Published');
  });
};

if (require.main === module) {
  main(
    path.resolve(__dirname, '../.output/chrome-mv3'),
    path.resolve(__dirname, '../zip'),
  );
}
