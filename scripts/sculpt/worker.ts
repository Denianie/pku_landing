import { parentPort } from 'node:worker_threads';
import { renderRows, type Shot } from './render.ts';
import { bunch, digit } from './balloons.ts';
import { clock, type ClockPose } from './clock.ts';
import { cannon, suitcase, volcano } from './party.ts';

export type Subject =
  | { prop: 'digit'; n: number }
  | { prop: 'bunch'; kind: 'purple' | 'orange' }
  | { prop: 'clock'; pose: ClockPose }
  | { prop: 'cannon' }
  | { prop: 'volcano' }
  | { prop: 'suitcase' };
export interface Job {
  id: number;
  subject: Subject;
  shot: Shot;
  from: number;
  to: number;
}

const build = (s: Subject) => {
  switch (s.prop) {
    case 'digit':
      return digit(s.n);
    case 'bunch':
      return bunch(s.kind);
    case 'clock':
      return clock(s.pose);
    case 'cannon':
      return cannon();
    case 'volcano':
      return volcano();
    case 'suitcase':
      return suitcase();
  }
};

parentPort!.on('message', (job: Job) => {
  const rows = renderRows(build(job.subject), job.shot, job.from, job.to);
  parentPort!.postMessage({ id: job.id, from: job.from, rows }, [rows.buffer as ArrayBuffer]);
});
