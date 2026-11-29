// Gray-Scott reaction-diffusion, the kind of model Turing described in his 1952 paper
function drawTuringPattern(target) {
  if (!target) {
    return;
  }

  // drawn once off-screen, then used as a tiled background (the grid wraps, so tiles join cleanly)
  var canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 128;
  if (!canvas.getContext) {
    return;
  }

  var width = canvas.width;
  var height = canvas.height;
  var cellCount = width * height;

  var FEED = 0.0367;
  var KILL = 0.0649;
  var DIFFUSION_U = 1.0;
  var DIFFUSION_V = 0.5;
  var TOTAL_STEPS = 3200;
  var STEPS_PER_CHUNK = 60;

  var u = new Float32Array(cellCount).fill(1);
  var v = new Float32Array(cellCount);
  var nextU = new Float32Array(cellCount);
  var nextV = new Float32Array(cellCount);

  // fixed seed, so the pattern is the same on every load
  var seed = 1952;
  function random() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  for (var s = 0; s < 300; s++) {
    var centerX = Math.floor(random() * width);
    var centerY = Math.floor(random() * height);
    for (var dy = -2; dy <= 2; dy++) {
      for (var dx = -2; dx <= 2; dx++) {
        var x = (centerX + dx + width) % width;
        var y = (centerY + dy + height) % height;
        u[y * width + x] = 0.5;
        v[y * width + x] = 0.25;
      }
    }
  }

  function step() {
    for (var y = 0; y < height; y++) {
      var up = ((y - 1 + height) % height) * width;
      var here = y * width;
      var down = ((y + 1) % height) * width;
      for (var x = 0; x < width; x++) {
        var left = (x - 1 + width) % width;
        var right = (x + 1) % width;
        var i = here + x;

        var laplaceU =
          -u[i] +
          0.2 * (u[here + left] + u[here + right] + u[up + x] + u[down + x]) +
          0.05 * (u[up + left] + u[up + right] + u[down + left] + u[down + right]);
        var laplaceV =
          -v[i] +
          0.2 * (v[here + left] + v[here + right] + v[up + x] + v[down + x]) +
          0.05 * (v[up + left] + v[up + right] + v[down + left] + v[down + right]);

        var reaction = u[i] * v[i] * v[i];
        nextU[i] = u[i] + DIFFUSION_U * laplaceU - reaction + FEED * (1 - u[i]);
        nextV[i] = v[i] + DIFFUSION_V * laplaceV + reaction - (KILL + FEED) * v[i];
      }
    }
    var swapU = u; u = nextU; nextU = swapU;
    var swapV = v; v = nextV; nextV = swapV;
  }

  function paint() {
    var context = canvas.getContext("2d");
    var image = context.createImageData(width, height);
    for (var i = 0; i < cellCount; i++) {
      var strength = Math.max(0, Math.min(1, v[i] * 3.2));
      image.data[i * 4] = 150;
      image.data[i * 4 + 1] = 196;
      image.data[i * 4 + 2] = 232;
      image.data[i * 4 + 3] = Math.round(strength * 255);
    }
    context.putImageData(image, 0, 0);
    target.style.backgroundImage = "url(" + canvas.toDataURL("image/png") + ")";
    target.classList.add("is-ready");
  }

  var stepsDone = 0;
  function runChunk() {
    var limit = Math.min(stepsDone + STEPS_PER_CHUNK, TOTAL_STEPS);
    while (stepsDone < limit) {
      step();
      stepsDone++;
    }
    if (stepsDone < TOTAL_STEPS) {
      window.setTimeout(runChunk, 0);
    } else {
      paint();
    }
  }

  runChunk();
}
