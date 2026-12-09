uniform vec3 uBottomColor;
uniform vec3 uHorizonColor;
uniform vec3 uZenithColor;
uniform float uTime;

varying vec3 vDir;

void main() {
  vec3 dir = normalize(vDir);
  float h = dir.y;

  // Pha màu từ đáy thẳm -> đường chân trời -> ánh nước trên cao
  vec3 col = mix(uHorizonColor, uBottomColor, smoothstep(0.0, -0.55, h));
  col = mix(col, uZenithColor, smoothstep(-0.05, 0.78, h));

  // Vệt ánh sáng mặt biển mờ ảo ngay trên đỉnh đầu (cửa sổ Snell)
  float snellWindow = pow(max(h, 0.0), 6.0);
  float shimmer = 0.92 + 0.08 * sin(uTime * 1.1 + dir.x * 6.0 + dir.z * 6.0);
  col += vec3(0.06, 0.28, 0.38) * snellWindow * shimmer;

  gl_FragColor = vec4(col, 1.0);
}
