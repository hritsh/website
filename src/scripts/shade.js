// Draws the networks behind the graph: one pattern each, dithered on a 4px grid.
const fragment = `
precision highp float;
uniform vec2 size;   // css pixels
uniform float cell, time;
uniform vec4 area[4]; // left, top, right, bottom
uniform vec2 from[4];

float bayer(vec2 p) {
	vec2 a = mod(p, 2.0), b = mod(floor(p / 2.0), 2.0);
	return (4.0 * (2.0 * a.x + 3.0 * a.y - 4.0 * a.x * a.y) + 2.0 * b.x + 3.0 * b.y - 4.0 * b.x * b.y + 0.5) / 16.0;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
	vec2 i = floor(p), f = smoothstep(0.0, 1.0, fract(p));
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
bool within(vec2 p, vec4 a) { return p.x > a.x && p.x < a.z && p.y > a.y && p.y < a.w; }

// tailscale's own grid of dots, with some of them lit
vec3 tailscale(vec2 c) {
	vec2 id = floor(c / 5.0), at = mod(c, 5.0);
	if (at.x >= 2.0 || at.y >= 2.0) return vec3(0.965, 0.957, 0.949);
	float lit = noise(id * 0.45 + vec2(time * 0.5, -time * 0.3));
	return lit > 0.62 ? vec3(0.42, 0.40, 0.39) : vec3(0.85, 0.83, 0.81);
}
// a radio pulse
vec3 bluetooth(vec2 p, vec2 c) {
	float wave = fract(distance(p, from[1]) / 90.0 - time * 0.35);
	return bayer(c) < pow(wave, 3.0) * 0.55 ? vec3(0.35, 0.68, 1.0) : vec3(0.92, 0.96, 1.0);
}
// the led strip, going round the colours
vec3 leds(vec2 p, vec2 c) {
	float far = distance(p, from[2]);
	vec3 color = 0.62 + 0.38 * cos(6.2832 * (floor(time * 1.5 - far / 60.0) / 24.0 + vec3(0.0, 0.33, 0.67)));
	return bayer(c) < 0.5 - far / 700.0 ? color : vec3(0.985, 0.98, 0.95);
}
vec3 internet(vec2 c) {
	float cloud = noise(c * 0.09 + vec2(time * 0.25, 0)) * 0.65 + noise(c * 0.22 + vec2(time * 0.4, 3)) * 0.35;
	return bayer(c) < (cloud - 0.35) * 1.5 ? vec3(0.98, 0.72, 0.45) : vec3(1.0, 0.955, 0.91);
}

void main() {
	vec2 c = floor(vec2(gl_FragCoord.x, size.y / cell - gl_FragCoord.y));
	vec2 p = (c + 0.5) * cell;
	vec4 color = vec4(0);
	// where two overlap they share the pixels
	bool odd = mod(floor(c.x / 2.0) + floor(c.y / 2.0), 2.0) < 1.0;
	if (within(p, area[0])) color = vec4(tailscale(c), 1);
	if (within(p, area[3])) color = vec4(internet(c), 1);
	if (within(p, area[1]) && (color.a < 1.0 || odd)) color = vec4(bluetooth(p, c), 1);
	if (within(p, area[2]) && (color.a < 1.0 || odd)) color = vec4(leds(p, c), 1);
	// kept pale, so the cables stand out
	gl_FragColor = vec4(mix(vec3(1), color.rgb, 0.42) * color.a, color.a);
}`;

export function shader(canvas) {
	const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: true });
	if (!gl) return () => {};
	const program = gl.createProgram();
	for (const [type, source] of [
		[gl.VERTEX_SHADER, "attribute vec2 p; void main() { gl_Position = vec4(p, 0, 1); }"],
		[gl.FRAGMENT_SHADER, fragment],
	]) {
		const shader = gl.createShader(type);
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
	}
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return () => {};
	gl.useProgram(program);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.bindAttribLocation(program, 0, "p");
	gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
	const at = (name) => gl.getUniformLocation(program, name);
	const [size, cell, time, area, from] = ["size", "cell", "time", "area", "from"].map(at);

	return ({ width, height, seconds, areas, centres, pixel }) => {
		const [w, h] = [Math.ceil(width / pixel), Math.ceil(height / pixel)];
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
			canvas.style.width = `${w * pixel}px`;
			canvas.style.height = `${h * pixel}px`;
			gl.viewport(0, 0, w, h);
		}
		gl.uniform2f(size, w * pixel, h * pixel);
		gl.uniform1f(cell, pixel);
		gl.uniform1f(time, seconds);
		gl.uniform4fv(area, areas.flat());
		gl.uniform2fv(from, centres.flat());
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	};
}
