import { hslToRgb, rgbToHsl, rgbToHex, hexToRgb } from './color-utils.js';

export class ColorTool extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.state = { h: 0, s: 100, l: 50 };
  }

  connectedCallback() {
    this.render();
    this.bindEvents();
    this.updateUI();
  }

  bindEvents() {
    const hue = this.shadowRoot.querySelector('#hue');
    const sat = this.shadowRoot.querySelector('#saturation');
    const light = this.shadowRoot.querySelector('#lightness');
    const hslInput = this.shadowRoot.querySelector('#hsl-input');
    const rgbInput = this.shadowRoot.querySelector('#rgb-input');
    const hexInput = this.shadowRoot.querySelector('#hex-input');

    hue.addEventListener('input', (e) => {
      this.state.h = +e.target.value;
      this.updateUI();
    });

    sat.addEventListener('input', (e) => {
      this.state.s = +e.target.value;
      this.updateUI();
    });

    light.addEventListener('input', (e) => {
      this.state.l = +e.target.value;
      this.updateUI();
    });

    hslInput.addEventListener('change', (e) => {
      const match = e.target.value.match(/hsl\((\d+),\s*(\d+)%?,\s*(\d+)%?\)/i);
      if (match) {
        this.state.h = +match[1];
        this.state.s = +match[2];
        this.state.l = +match[3];
        this.updateUI();
      }
    });

    rgbInput.addEventListener('change', (e) => {
      const match = e.target.value.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/i);
      if (match) {
        const [h, s, l] = rgbToHsl(+match[1], +match[2], +match[3]);
        this.state.h = h;
        this.state.s = s;
        this.state.l = l;
        this.updateUI();
      }
    });

    hexInput.addEventListener('change', (e) => {
      const rgb = hexToRgb(e.target.value);
      const [h, s, l] = rgbToHsl(...rgb);
      this.state.h = h;
      this.state.s = s;
      this.state.l = l;
      this.updateUI();
    });
  }

  updateUI() {
    const { h, s, l } = this.state;
    const rgb = hslToRgb(h, s, l);
    const hex = rgbToHex(...rgb);

    this.shadowRoot.querySelector('#hue').value = h;
    this.shadowRoot.querySelector('#saturation').value = s;
    this.shadowRoot.querySelector('#lightness').value = l;

    this.shadowRoot.querySelector('#hsl-input').value = `hsl(${h}, ${s}%, ${l}%)`;
    this.shadowRoot.querySelector('#rgb-input').value = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
    this.shadowRoot.querySelector('#hex-input').value = hex;

    this.shadowRoot.querySelector('#color-display').style.background = hex;
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          font-family: sans-serif;
          display: block;
          padding: 1rem;
          border: 1px solid #ccc;
          width: 250px;
        }
        input[type="range"] {
          width: 100%;
        }
        #color-display {
          width: 100%;
          height: 50px;
          margin-top: 10px;
          border: 1px solid #ccc;
        }
        .input-group {
          margin-bottom: 0.5rem;
        }
      </style>

      <div class="input-group">
        <label>Hue</label>
        <input type="range" id="hue" min="0" max="360">
      </div>
      <div class="input-group">
        <label>Saturation</label>
        <input type="range" id="saturation" min="0" max="100">
      </div>
      <div class="input-group">
        <label>Lightness</label>
        <input type="range" id="lightness" min="0" max="100">
      </div>

      <div class="input-group">
        <input type="text" id="hsl-input" placeholder="hsl(0, 100%, 50%)">
      </div>
      <div class="input-group">
        <input type="text" id="rgb-input" placeholder="rgb(255, 0, 0)">
      </div>
      <div class="input-group">
        <input type="text" id="hex-input" placeholder="#ff0000">
      </div>

      <div id="color-display"></div>
    `;
  }
}

customElements.define('color-tool', ColorTool);
