export const MATERIALS = [
  { name: 'Steel', density: 7850, yieldStrength: 250, tensileStrength: 400, modulusOfElasticity: 200, poissonsRatio: 0.3 },
  { name: 'Stainless Steel', density: 8000, yieldStrength: 215, tensileStrength: 505, modulusOfElasticity: 193, poissonsRatio: 0.29 },
  { name: 'Aluminum 6061', density: 2700, yieldStrength: 276, tensileStrength: 310, modulusOfElasticity: 69, poissonsRatio: 0.33 },
  { name: 'Aluminum 7075', density: 2810, yieldStrength: 503, tensileStrength: 572, modulusOfElasticity: 71.7, poissonsRatio: 0.33 },
  { name: 'Titanium Grade 5', density: 4430, yieldStrength: 830, tensileStrength: 900, modulusOfElasticity: 114, poissonsRatio: 0.34 },
  { name: 'Brass', density: 8500, yieldStrength: 200, tensileStrength: 380, modulusOfElasticity: 97, poissonsRatio: 0.31 },
  { name: 'Copper', density: 8960, yieldStrength: 70, tensileStrength: 220, modulusOfElasticity: 110, poissonsRatio: 0.35 },
  { name: 'Carbon Fiber', density: 1600, yieldStrength: 600, tensileStrength: 700, modulusOfElasticity: 70, poissonsRatio: 0.1 },
];

export const PART_TYPES = [
  { value: 'bracket', label: 'Bracket', icon: '⊓' },
  { value: 'plate', label: 'Plate', icon: '▬' },
  { value: 'shaft', label: 'Shaft', icon: '⊙' },
  { value: 'hole_pattern', label: 'Hole Pattern', icon: '◎' },
  { value: 'custom', label: 'Custom', icon: '◇' },
];

export const EXPORT_FORMATS = ['step', 'stl', 'iges', 'dxf', 'obj'];

export const MOUNTING_TYPES = [
  'Surface Mount', 'Flange Mount', 'Through-hole', 'Threaded Insert', 'Weld-on', 'Clamp-on',
];

export const SIMULATION_TYPES = [
  { value: 'stress', label: 'Stress Analysis', icon: '⚡' },
  { value: 'thermal', label: 'Thermal Analysis', icon: '🌡' },
  { value: 'fatigue', label: 'Fatigue Analysis', icon: '⟳' },
  { value: 'modal', label: 'Modal Analysis', icon: '〰' },
];
