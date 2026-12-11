// A stack of three books.
import { near, type Drawer } from './kit.ts';

export const drawBooks: Drawer = ({ sim }, o, p) => {
  p.R(-20, -10, 40, 10);
  p.R(-16, -20, 34, 10);
  p.R(-22, -30, 38, 10);
  p.below(o.title, o.meta);
  p.story(40, near(sim, o, 40), o.story, o.story2);
};
