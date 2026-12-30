// Declaration files are outside LWC discovery. This import would trigger LP031 in a module.
import type { WireAdapter } from 'wire-service';

export type SandboxAdapter = WireAdapter;
