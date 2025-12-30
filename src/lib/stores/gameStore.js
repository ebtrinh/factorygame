import { writable } from 'svelte/store';

// Resource types with colors for display
export const RESOURCE_TYPES = {
  iron: { name: 'Iron Ore', color: '#94a3b8', icon: 'ore' },
  copper: { name: 'Copper Ore', color: '#f97316', icon: 'ore' },
  coal: { name: 'Coal', color: '#374151', icon: 'ore' },
  silicon: { name: 'Silicon', color: '#06b6d4', icon: 'ore' },
  ironPlate: { name: 'Iron Plate', color: '#64748b', icon: 'plate' },
  copperWire: { name: 'Copper Wire', color: '#ea580c', icon: 'wire' },
  circuit: { name: 'Circuit', color: '#22c55e', icon: 'circuit' },
  redScience: { name: 'Automation Science', color: '#ef4444', icon: 'science' },
  greenScience: { name: 'Logistics Science', color: '#22c55e', icon: 'science' }
};

// Recipes for assemblers - inputs, output, and craft time in ms
export const RECIPES = {
  ironPlate: {
    name: 'Iron Plate',
    inputs: { iron: 2 },
    output: { ironPlate: 1 },
    craftTime: 2000
  },
  copperWire: {
    name: 'Copper Wire',
    inputs: { copper: 1 },
    output: { copperWire: 2 },
    craftTime: 1500
  },
  circuit: {
    name: 'Circuit',
    inputs: { ironPlate: 1, copperWire: 2 },
    output: { circuit: 1 },
    craftTime: 3000
  },
  advancedCircuit: {
    name: 'Advanced Circuit',
    inputs: { circuit: 2, silicon: 1 },
    output: { advancedCircuit: 1 },
    craftTime: 5000
  }
};

// Science recipes (only for Science Foundry)
export const SCIENCE_RECIPES = {
  redScience: {
    name: 'Automation Science',
    inputs: { ironPlate: 2, copperWire: 3 },
    output: { redScience: 1 },
    craftTime: 4000
  },
  greenScience: {
    name: 'Logistics Science',
    inputs: { circuit: 2, ironPlate: 1 },
    output: { greenScience: 1 },
    craftTime: 6000
  }
};

// Add advancedCircuit to resource types
RESOURCE_TYPES.advancedCircuit = { name: 'Advanced Circuit', color: '#a855f7', icon: 'circuit' };

// Tech tree - research unlocks
export const TECH_TREE = {
  automation1: {
    name: 'Automation I',
    description: 'Basic automation principles',
    cost: { redScience: 10 },
    requires: [],
    tier: 1
  },
  logistics1: {
    name: 'Logistics I',
    description: 'Improved belt routing',
    cost: { redScience: 15 },
    requires: ['automation1'],
    tier: 1
  },
  electronics1: {
    name: 'Electronics I',
    description: 'Basic circuit manufacturing',
    cost: { redScience: 20, greenScience: 10 },
    requires: ['automation1'],
    tier: 2
  },
  automation2: {
    name: 'Automation II',
    description: 'Advanced automation',
    cost: { redScience: 30, greenScience: 20 },
    requires: ['logistics1', 'electronics1'],
    tier: 2
  },
  advancedElectronics: {
    name: 'Advanced Electronics',
    description: 'Complex circuitry',
    cost: { redScience: 50, greenScience: 40 },
    requires: ['electronics1'],
    tier: 3
  },
  logistics2: {
    name: 'Logistics II',
    description: 'High-speed belts',
    cost: { redScience: 40, greenScience: 30 },
    requires: ['automation2'],
    tier: 3
  }
};

// Node types configuration
export const NODE_TYPES = {
  extractor: {
    title: 'Raw Extractor',
    color: 'amber',
    icon: 'extractor',
    description: 'Gathers Raw Matter',
    isBuilding: true,
    outputs: ['iron', 'copper', 'coal', 'silicon'],
    cost: { ironPlate: 4, copperWire: 2 }
  },
  assembler: {
    title: 'Main Assembler',
    color: 'blue',
    icon: 'assembler',
    description: 'Processes Resources',
    isBuilding: true,
    cost: { ironPlate: 6, copperWire: 4, circuit: 2 }
  },
  splitter: {
    title: 'Logic Splitter',
    color: 'purple',
    icon: 'splitter',
    description: 'Routes Logistics',
    isBuilding: true,
    cost: { ironPlate: 3, circuit: 2 }
  },
  depot: {
    title: 'Resource Depot',
    color: 'green',
    icon: 'depot',
    description: 'Stores to Global',
    isBuilding: true,
    cost: { ironPlate: 5, copperWire: 3 }
  },
  junction: {
    title: 'Junction',
    color: 'slate',
    icon: 'junction',
    description: 'Routes Belt',
    isBuilding: false,
    cost: { ironPlate: 1 }
  },
  lab: {
    title: 'Research Lab',
    color: 'cyan',
    icon: 'lab',
    description: 'Consumes for Science',
    isBuilding: true,
    cost: { ironPlate: 10, circuit: 5, copperWire: 6 }
  },
  foundry: {
    title: 'Science Foundry',
    color: 'red',
    icon: 'foundry',
    description: 'Creates Science Packs',
    isBuilding: true,
    cost: { ironPlate: 8, circuit: 4, copperWire: 5 }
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
    packets: [], // Moving resources on belts
    viewport: {
      scale: 1,
      panX: 0,
      panY: 0
    },
    resources: {
      iron: 50,
      copper: 30,
      coal: 0,
      silicon: 0,
      ironPlate: 0,
      copperWire: 0,
      circuit: 0,
      advancedCircuit: 0,
      redScience: 0,
      greenScience: 0
    },
    research: {
      current: null, // Currently researching tech ID
      completed: [], // Array of completed tech IDs
      progress: {} // { techId: { redScience: amount, greenScience: amount, ... } }
    },
    settings: {
      buildingCostsEnabled: true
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
        title: config.title,
        inventory: {},
        producing: type === 'extractor' ? 'iron' : null,
        recipe: type === 'assembler' ? 'ironPlate' : (type === 'foundry' ? 'redScience' : null),
        craftProgress: 0,
        isCrafting: false,
        lastProduced: 0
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
    addConnection: (fromId, toId, fromPort = 'output') => update(state => {
      // Check if this exact connection already exists
      const exists = state.connections.some(c => c.from === fromId && c.to === toId);
      if (exists) return state;

      // Get the source node to check its type
      const fromNode = state.nodes.find(n => n.id === fromId);
      if (!fromNode) return state;

      // Count existing outputs from this node
      const existingOutputs = state.connections.filter(c => c.from === fromId);

      // Junctions can have 2 outputs, everything else can only have 1
      const maxOutputs = fromNode.type === 'junction' ? 2 : 1;
      if (existingOutputs.length >= maxOutputs) return state;

      // For junctions, determine which port this is
      const portIndex = fromNode.type === 'junction' ? existingOutputs.length : 0;
      const actualFromPort = fromNode.type === 'junction' ? `output${portIndex}` : 'output';

      const connId = `belt_${fromId}_${toId}_${actualFromPort}`;
      return {
        ...state,
        connections: [...state.connections, { id: connId, from: fromId, to: toId, fromPort: actualFromPort }]
      };
    }),

    removeConnection: (connId) => update(state => ({
      ...state,
      connections: state.connections.filter(c => c.id !== connId),
      packets: state.packets.filter(p => p.connectionId !== connId)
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

    // Resource operations
    addResource: (resourceType, amount) => update(state => ({
      ...state,
      resources: {
        ...state.resources,
        [resourceType]: (state.resources[resourceType] || 0) + amount
      }
    })),

    // Check if player can afford a cost
    canAfford: (cost) => {
      let result = true;
      const unsubscribe = subscribe(state => {
        result = Object.entries(cost || {}).every(
          ([resource, amount]) => (state.resources[resource] || 0) >= amount
        );
      });
      unsubscribe();
      return result;
    },

    // Spend resources (returns true if successful)
    spendResources: (cost) => {
      let success = false;
      update(state => {
        const canAfford = Object.entries(cost || {}).every(
          ([resource, amount]) => (state.resources[resource] || 0) >= amount
        );
        if (!canAfford) return state;

        const newResources = { ...state.resources };
        Object.entries(cost).forEach(([resource, amount]) => {
          newResources[resource] = (newResources[resource] || 0) - amount;
        });
        success = true;
        return { ...state, resources: newResources };
      });
      return success;
    },

    updateNodeInventory: (nodeId, inventory) => update(state => ({
      ...state,
      nodes: state.nodes.map(n =>
        n.id === nodeId ? { ...n, inventory } : n
      )
    })),

    addToNodeInventory: (nodeId, resourceType, amount) => update(state => ({
      ...state,
      nodes: state.nodes.map(n =>
        n.id === nodeId
          ? { ...n, inventory: { ...n.inventory, [resourceType]: (n.inventory[resourceType] || 0) + amount } }
          : n
      )
    })),

    setNodeProducing: (nodeId, resourceType) => update(state => ({
      ...state,
      nodes: state.nodes.map(n =>
        n.id === nodeId ? { ...n, producing: resourceType } : n
      )
    })),

    setNodeRecipe: (nodeId, recipeId) => update(state => ({
      ...state,
      nodes: state.nodes.map(n =>
        n.id === nodeId ? { ...n, recipe: recipeId, craftProgress: 0, isCrafting: false } : n
      )
    })),

    updateNodeCrafting: (nodeId, updates) => update(state => ({
      ...state,
      nodes: state.nodes.map(n =>
        n.id === nodeId ? { ...n, ...updates } : n
      )
    })),

    // Packet operations (flowing resources on belts)
    addPacket: (connectionId, resourceType) => update(state => {
      const packetId = generateId('pkt');
      return {
        ...state,
        packets: [...state.packets, {
          id: packetId,
          connectionId,
          resourceType,
          progress: 0 // 0 to 1
        }]
      };
    }),

    updatePackets: (deltaProgress) => update(state => {
      const arrivedPackets = [];
      const activePackets = [];

      state.packets.forEach(packet => {
        const newProgress = packet.progress + deltaProgress;
        if (newProgress >= 1) {
          arrivedPackets.push(packet);
        } else {
          activePackets.push({ ...packet, progress: newProgress });
        }
      });

      // Process arrived packets - add to destination node inventory
      let updatedNodes = state.nodes;
      arrivedPackets.forEach(packet => {
        const connection = state.connections.find(c => c.id === packet.connectionId);
        if (connection) {
          updatedNodes = updatedNodes.map(n => {
            if (n.id === connection.to) {
              return {
                ...n,
                inventory: {
                  ...n.inventory,
                  [packet.resourceType]: (n.inventory[packet.resourceType] || 0) + 1
                }
              };
            }
            return n;
          });
        }
      });

      return {
        ...state,
        packets: activePackets,
        nodes: updatedNodes
      };
    }),

    removePacketsForConnection: (connectionId) => update(state => ({
      ...state,
      packets: state.packets.filter(p => p.connectionId !== connectionId)
    })),

    // Research operations
    setCurrentResearch: (techId) => update(state => ({
      ...state,
      research: {
        ...state.research,
        current: techId,
        progress: {
          ...state.research.progress,
          [techId]: state.research.progress[techId] || {}
        }
      }
    })),

    addResearchProgress: (techId, scienceType, amount) => update(state => {
      const tech = TECH_TREE[techId];
      if (!tech) return state;

      const currentProgress = state.research.progress[techId] || {};
      const newProgress = {
        ...currentProgress,
        [scienceType]: (currentProgress[scienceType] || 0) + amount
      };

      // Check if research is complete
      const isComplete = Object.entries(tech.cost).every(
        ([resource, needed]) => (newProgress[resource] || 0) >= needed
      );

      if (isComplete) {
        return {
          ...state,
          research: {
            ...state.research,
            current: null,
            completed: [...state.research.completed, techId],
            progress: {
              ...state.research.progress,
              [techId]: newProgress
            }
          }
        };
      }

      return {
        ...state,
        research: {
          ...state.research,
          progress: {
            ...state.research.progress,
            [techId]: newProgress
          }
        }
      };
    }),

    // Settings operations
    toggleBuildingCosts: () => update(state => ({
      ...state,
      settings: {
        ...state.settings,
        buildingCostsEnabled: !state.settings.buildingCostsEnabled
      }
    })),

    // Utility operations
    clear: () => update(state => ({
      ...state,
      nodes: [],
      connections: [],
      packets: [],
      resources: { iron: 50, copper: 30, coal: 0, silicon: 0, ironPlate: 0, copperWire: 0, circuit: 0, advancedCircuit: 0, redScience: 0, greenScience: 0 }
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
