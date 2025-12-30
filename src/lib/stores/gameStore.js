import { writable } from 'svelte/store';

// Node types configuration
export const NODE_TYPES = {
  extractor: {
    title: 'Raw Extractor',
    color: 'amber',
    icon: 'extractor',
    description: 'Gathers Raw Matter'
  },
  assembler: {
    title: 'Main Assembler',
    color: 'blue',
    icon: 'assembler',
    description: 'Processes Resources'
  },
  splitter: {
    title: 'Logic Splitter',
    color: 'purple',
    icon: 'splitter',
    description: 'Routes Logistics'
  }
};

// Generate unique ID
function generateId(prefix) {
  return `${prefix}_${Math.random().toString(36).substr(2, 5)}`;
}

// Create the main game store
function createGameStore() {
  const { subscribe, set, update } = writable({
    nodes: [],
    connections: [],
    viewport: {
      scale: 1,
      panX: 0,
      panY: 0
    }
  });

  return {
    subscribe,

    // Node operations
    addNode: (type, x, y, id = null) => update(state => {
      const nodeId = id || generateId('mod');
      const config = NODE_TYPES[type];
      const newNode = {
        id: nodeId,
        type,
        x,
        y,
        title: config.title
      };
      return {
        ...state,
        nodes: [...state.nodes, newNode]
      };
    }),

    deleteNode: (nodeId) => update(state => ({
      ...state,
      nodes: state.nodes.filter(n => n.id !== nodeId),
      connections: state.connections.filter(c => c.from !== nodeId && c.to !== nodeId)
    })),

    updateNodePosition: (nodeId, x, y) => update(state => ({
      ...state,
      nodes: state.nodes.map(n =>
        n.id === nodeId ? { ...n, x, y } : n
      )
    })),

    // Connection operations
    addConnection: (fromId, toId) => update(state => {
      const exists = state.connections.some(c => c.from === fromId && c.to === toId);
      if (exists) return state;

      const connId = `belt_${fromId}_${toId}`;
      return {
        ...state,
        connections: [...state.connections, { id: connId, from: fromId, to: toId }]
      };
    }),

    removeConnection: (connId) => update(state => ({
      ...state,
      connections: state.connections.filter(c => c.id !== connId)
    })),

    // Viewport operations
    setViewport: (scale, panX, panY) => update(state => ({
      ...state,
      viewport: { scale, panX, panY }
    })),

    updateViewport: (updates) => update(state => ({
      ...state,
      viewport: { ...state.viewport, ...updates }
    })),

    // Utility operations
    clear: () => update(state => ({
      ...state,
      nodes: [],
      connections: []
    })),

    exportData: (state) => ({
      factory_id: 'sector_7g',
      blueprint: {
        nodes: state.nodes,
        connections: state.connections
      },
      timestamp: Date.now()
    }),

    importData: (data) => set({
      nodes: data.blueprint.nodes || [],
      connections: data.blueprint.connections || [],
      viewport: { scale: 1, panX: 0, panY: 0 }
    })
  };
}

export const gameStore = createGameStore();
