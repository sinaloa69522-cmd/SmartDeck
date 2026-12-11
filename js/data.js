/* SmartDeck reference data: materials, prices, spans, states, presets. */
window.SD = window.SD || {};
(function (SD) {
  // Decking. lf = price per linear foot of board, lab = installed labor $/sq ft, stock = board lengths sold.
  SD.DECK = {
    pt:   { lf: 0.95, c: '#a8975f', clip: false, lab: 18, stock: [8, 10, 12, 14, 16, 20], life: '15–20', warr: 0 },
    ced:  { lf: 2.7,  c: '#bb7442', clip: false, lab: 22, stock: [8, 10, 12, 14, 16], life: '15–20', warr: 0 },
    comp: { lf: 2.9,  clip: true, lab: 24, colors: true, stock: [12, 16, 20], life: '25–30', warr: 25 },
    cap:  { lf: 4.6,  clip: true, lab: 27, colors: true, stock: [12, 16, 20], life: '30–50', warr: 50 },
    pvc:  { lf: 5.4,  clip: true, lab: 29, colors: true, stock: [12, 16, 20], life: '50+', warr: 50 },
    ipe:  { lf: 6.3,  c: '#7d4426', clip: true, lab: 34, stock: [8, 10, 12, 14, 16, 20], life: '40+', warr: 0 }
  };
  SD.COLORS = { gris: '#8f8b84', cafe: '#6e4c36', tostado: '#a8845c', carbon: '#4d4c4a', ceniza: '#c2bcb0', teca: '#8a5a3b' };
  SD.RAIL = {
    none:  { lf: 0,  post: 0 },
    wood:  { lf: 26, post: 24, c: '#b5a575', pw: 0.29 },
    comp:  { lf: 58, post: 48, c: '#ece9e2', pw: 0.38 },
    alu:   { lf: 66, post: 58, c: '#26282a', pw: 0.21 },
    cable: { lf: 98, post: 95, c: '#2b2d2f', pw: 0.21 }
  };
  // Approximate IRC 2021 Table R507.6 joist spans, No. 2 Southern Pine, 40 psf live + 10 psf dead (feet).
  SD.SPAN = { '2x8': { 12: 13.08, 16: 11.83, 24: 9.67 }, '2x10': { 12: 16.17, 16: 14, 24: 11.42 }, '2x12': { 12: 18, 16: 16.5, 24: 13.5 } };
  SD.DEP = { '2x4': 3.5, '2x6': 5.5, '2x8': 7.25, '2x10': 9.25, '2x12': 11.25 };
  SD.LF = { '2x2': 0.45, '2x4': 0.75, '2x6': 1.05, '2x8': 1.45, '2x10': 1.95, '2x12': 2.6, '6x6': 5.8 };
  SD.LUMBER_STOCK = [8, 10, 12, 14, 16, 20];
  SD.PT = '#8f7f55';
  // Typical footing (frost) depth in inches and a high ground-snow flag. Varies by county; always confirm locally.
  SD.STATES = {
    AL: ['Alabama', 12, 0], AK: ['Alaska', 60, 1], AZ: ['Arizona', 12, 0], AR: ['Arkansas', 12, 0], CA: ['California', 12, 0],
    CO: ['Colorado', 36, 1], CT: ['Connecticut', 42, 1], DE: ['Delaware', 24, 0], DC: ['District of Columbia', 30, 0], FL: ['Florida', 12, 0],
    GA: ['Georgia', 12, 0], HI: ['Hawaii', 12, 0], ID: ['Idaho', 24, 1], IL: ['Illinois', 42, 0], IN: ['Indiana', 36, 0],
    IA: ['Iowa', 48, 1], KS: ['Kansas', 36, 0], KY: ['Kentucky', 24, 0], LA: ['Louisiana', 12, 0], ME: ['Maine', 60, 1],
    MD: ['Maryland', 30, 0], MA: ['Massachusetts', 48, 1], MI: ['Michigan', 42, 1], MN: ['Minnesota', 60, 1], MS: ['Mississippi', 12, 0],
    MO: ['Missouri', 36, 0], MT: ['Montana', 48, 1], NE: ['Nebraska', 42, 0], NV: ['Nevada', 24, 0], NH: ['New Hampshire', 48, 1],
    NJ: ['New Jersey', 36, 0], NM: ['New Mexico', 24, 0], NY: ['New York', 48, 1], NC: ['North Carolina', 18, 0], ND: ['North Dakota', 60, 1],
    OH: ['Ohio', 36, 0], OK: ['Oklahoma', 18, 0], OR: ['Oregon', 18, 0], PA: ['Pennsylvania', 36, 0], RI: ['Rhode Island', 42, 0],
    SC: ['South Carolina', 12, 0], SD: ['South Dakota', 48, 1], TN: ['Tennessee', 18, 0], TX: ['Texas', 12, 0], UT: ['Utah', 30, 1],
    VT: ['Vermont', 60, 1], VA: ['Virginia', 24, 0], WA: ['Washington', 24, 0], WV: ['West Virginia', 24, 0], WI: ['Wisconsin', 48, 1],
    WY: ['Wyoming', 48, 1]
  };
  SD.DEFAULT = {
    shape: 'rect', W: 20, D: 14, H: 60, W2: 10, D2: 8, H2: 18, W3: 12, D3: 8, H3: 8, PW: 16, PL: 32, PB: 6, ptype: 'above', psides: 'all', stories: '1', C: 4, cut: 'both', side: 'right',
    roof: 'none', att: '1', deck: 'comp', col: 'gris', frame: false, fcol: 'carbon', pat: 'par', sp: '16',
    rail: 'alu', stairs: true, sw: 4, stairSec: 'main', stairSide: 'front', stairPos: 50,
    screen: false, lights: false, skirt: 'none', state: 'TX', frost: 12, lab: true, tax: 7
  };
  SD.PRESETS = [
    ['pre_a', { shape: 'rect', W: 16, D: 12, H: 24, deck: 'pt', rail: 'none', roof: 'none', att: '1', pat: 'par', sp: '16', frame: false, sw: 4 }],
    ['pre_b', { shape: 'rect', W: 20, D: 14, H: 60, deck: 'comp', col: 'gris', rail: 'alu', roof: 'none', att: '1', pat: 'par', sp: '16', frame: false, sw: 4 }],
    ['pre_c', { shape: 'rect', W: 24, D: 10, H: 30, deck: 'ced', rail: 'wood', roof: 'roof', att: '1', pat: 'par', sp: '16', frame: false, sw: 6, screen: false }],
    ['pre_d', { shape: 'rect', W: 16, D: 16, H: 40, deck: 'pvc', col: 'tostado', rail: 'cable', roof: 'none', att: '0', pat: 'diag', sp: '12', frame: true, fcol: 'cafe', sw: 5 }],
    ['pre_e', { shape: 'L', W: 20, D: 12, W2: 10, D2: 8, side: 'right', H: 36, deck: 'cap', col: 'cafe', frame: true, fcol: 'carbon', rail: 'alu', roof: 'none', att: '1', pat: 'par', sp: '16', stairSec: 'ext', stairSide: 'front', sw: 5 }],
    ['pre_f', { shape: 'wrap', W: 28, D: 8, W2: 8, D2: 16, H: 30, deck: 'comp', col: 'tostado', frame: false, rail: 'comp', roof: 'none', att: '1', pat: 'par', sp: '16', stairSec: 'main', stairSide: 'front', sw: 5 }],
    ['pre_g', { shape: 'two', W: 18, D: 12, W2: 16, D2: 10, H2: 16, side: 'center', H: 54, deck: 'comp', col: 'gris', frame: true, fcol: 'carbon', rail: 'alu', roof: 'none', att: '1', pat: 'par', sp: '16', stairSec: 'lower', stairSide: 'front', sw: 5 }],
    ['pre_h', { shape: 'chamfer', W: 18, D: 14, C: 5, cut: 'both', H: 40, deck: 'cap', col: 'gris', frame: true, fcol: 'carbon', rail: 'alu', roof: 'pergola', att: '1', pat: 'par', sp: '16', lights: true, sw: 5 }],
    ['pre_i', { shape: 'rect', W: 16, D: 12, H: 30, deck: 'comp', col: 'ceniza', rail: 'alu', roof: 'roof', att: '1', pat: 'par', sp: '16', screen: true, lights: true, skirt: 'boards', sw: 4 }],
    ['pre_j', { shape: 'rect', W: 16, D: 12, H: 124, stories: '2', deck: 'comp', col: 'gris', rail: 'alu', roof: 'none', att: '1', pat: 'par', sp: '16', frame: true, fcol: 'carbon', stairSec: 'main', stairSide: 'right', stairPos: 50, sw: 4 }],
    ['pre_k', { shape: 'three', W: 16, D: 12, W2: 20, D2: 10, H2: 54, W3: 14, D3: 8, H3: 14, side: 'center', H: 110, stories: '2', deck: 'cap', col: 'cafe', frame: true, fcol: 'carbon', rail: 'alu', roof: 'none', att: '1', pat: 'par', sp: '16', stairSec: 'third', stairSide: 'front', sw: 5 }],
    ['pre_l', { shape: 'pool', PW: 15, PL: 24, PB: 5, ptype: 'above', psides: 'three', H: 48, att: '0', deck: 'comp', col: 'tostado', rail: 'alu', roof: 'none', pat: 'par', sp: '16', frame: false, stairSec: 'pright', stairSide: 'front', stairPos: 50, sw: 4 }],
    ['pre_m', { shape: 'pool', PW: 16, PL: 32, PB: 6, ptype: 'in', psides: 'all', H: 12, att: '1', deck: 'pvc', col: 'gris', rail: 'none', roof: 'none', pat: 'par', sp: '12', frame: true, fcol: 'carbon', stairs: false, skirt: 'boards' }]
  ];
  SD.SETTINGS_DEFAULT = {
    lang: 'en', company: { name: '', license: '', phone: '', email: '', address: '', web: '', logo: '' },
    markup: 20, deposit: 30, valid: 30, terms: '', labor: {}
  };
})(window.SD);
