import { z } from "zod";

// The renderer's CSP blocks `new Function`, which Zod probes for while building
// a schema. Import this before any module that defines one.
z.config({ jitless: true });
