/* ============================================================================
   JARVIS — MockMemoryService
   ========================================================================== */

import type { MemoryCluster, MemoryNode } from '../core/types';
import type { MemoryService } from './types';
import { MEMORY_CLUSTERS, MEMORY_NODES } from './mockData';

class MockMemory implements MemoryService {
  getClusters(): MemoryCluster[] {
    return MEMORY_CLUSTERS.map((c) => ({ ...c }));
  }

  getNodes(): MemoryNode[] {
    return MEMORY_NODES.map((n) => ({ ...n }));
  }

  search(q: string): MemoryNode[] {
    const needle = q.trim().toLowerCase();
    if (!needle) return this.getNodes();
    return this.getNodes().filter(
      (n) =>
        n.label.toLowerCase().includes(needle) ||
        n.detail.toLowerCase().includes(needle) ||
        n.cluster.includes(needle),
    );
  }
}

export const mockMemoryService: MemoryService = new MockMemory();
