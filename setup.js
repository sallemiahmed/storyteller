const { spawn, execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const subdir = path.join(__dirname, 'storyteller-mid-level-developer-hiring-task-main');
const nodeModules = path.join(subdir, 'node_modules');

const spinner = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
let spinnerIndex = 0;
let spinnerInterval;

function startSpinner(message) {
  process.stdout.write('\x1B[?25l'); // Hide cursor
  spinnerInterval = setInterval(() => {
    process.stdout.write(`\r${spinner[spinnerIndex]} ${message}`);
    spinnerIndex = (spinnerIndex + 1) % spinner.length;
  }, 80);
}

function stopSpinner(success, message) {
  clearInterval(spinnerInterval);
  process.stdout.write('\r\x1B[K'); // Clear line
  console.log(success ? `✓ ${message}` : `✗ ${message}`);
  process.stdout.write('\x1B[?25h'); // Show cursor
}

function progressBar(current, total, width = 30) {
  const percent = Math.round((current / total) * 100);
  const filled = Math.round((current / total) * width);
  const empty = width - filled;
  const bar = '█'.repeat(filled) + '░'.repeat(empty);
  return `[${bar}] ${percent}%`;
}

async function installDeps() {
  return new Promise((resolve, reject) => {
    console.log('\n📦 Installing dependencies...\n');

    const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const install = spawn(npm, ['install'], { cwd: subdir, shell: true });

    let packages = 0;
    let totalPackages = 243; // Approximate from previous run

    install.stdout.on('data', (data) => {
      const line = data.toString();
      // Count added packages
      const match = line.match(/added (\d+) packages/);
      if (match) {
        packages = parseInt(match[1]);
      }
      // Show progress for package resolution
      if (line.includes('added') || line.includes('packages')) {
        process.stdout.write(`\r   ${progressBar(packages || totalPackages, totalPackages)} Installing packages...   `);
      }
    });

    install.stderr.on('data', (data) => {
      // npm writes progress to stderr
      const line = data.toString();
      if (line.includes('added')) {
        const match = line.match(/added (\d+)/);
        if (match) packages = parseInt(match[1]);
      }
    });

    install.on('close', (code) => {
      process.stdout.write('\r\x1B[K');
      if (code === 0) {
        console.log(`   ${progressBar(1, 1)} Dependencies installed!\n`);
        resolve();
      } else {
        reject(new Error(`npm install failed with code ${code}`));
      }
    });
  });
}

async function build() {
  return new Promise((resolve, reject) => {
    startSpinner('Building TypeScript...');

    const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const build = spawn(npm, ['run', 'build'], { cwd: subdir, shell: true });

    build.on('close', (code) => {
      if (code === 0) {
        stopSpinner(true, 'Build complete!');
        resolve();
      } else {
        stopSpinner(false, 'Build failed');
        reject(new Error(`Build failed with code ${code}`));
      }
    });
  });
}

async function startServer() {
  console.log('\n🚀 Starting server...\n');

  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const server = spawn('node', ['dist/server.js'], {
    cwd: subdir,
    stdio: 'inherit',
    shell: true
  });

  server.on('error', (err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

async function main() {
  console.log('\n╔════════════════════════════════════╗');
  console.log('║     📖 Storyteller Generator       ║');
  console.log('╚════════════════════════════════════╝\n');

  try {
    // Check if node_modules exists
    if (!fs.existsSync(nodeModules)) {
      await installDeps();
    } else {
      console.log('✓ Dependencies already installed\n');
    }

    // Build
    await build();

    // Start server
    await startServer();

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

main();
