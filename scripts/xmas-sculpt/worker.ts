import { parentPort } from 'node:worker_threads';
import { renderRows, type Shot } from './render.ts';
import { snowman, type SnowmanPose } from './snowman.ts';
import { reindeer, type ReindeerPose } from './reindeer.ts';
import { fir } from './fir.ts';
import { flake, puff } from './flakes.ts';
import { bauble, garland } from './garland.ts';

export type Subject =
  | { prop: 'snowman'; pose: SnowmanPose }
  | { prop: 'reindeer'; pose: ReindeerPose }
  | { prop: 'fir' }
  | { prop: 'flake'; kind: number }
  | { prop: 'puff'; kind: number }
  | { prop: 'garland' }
  | { prop: 'bauble'; kind: 'purple' | 'orange' };
export interface Job {
  id: number;
  subject: Subject;
  shot: Shot;
  from: number;
  to: number;
}

const build = (s: Subject) => {
  switch (s.prop) {
    case 'snowman':
      return snowman(s.pose);
    case 'reindeer':
      return reindeer(s.pose);
    case 'fir':
      return fir();
    case 'flake':
      return flake(s.kind);
    case 'puff':
      return puff(s.kind);
    case 'garland':
      return garland();
    case 'bauble':
      return bauble(s.kind);
  }
};

parentPort!.on('message', (job: Job) => {
  const rows = renderRows(build(job.subject), job.shot, job.from, job.to);
  parentPort!.postMessage({ id: job.id, from: job.from, rows }, [rows.buffer as ArrayBuffer]);
});
