// start-electron.cjs - Electron启动脚本
const { spawn } = require('child_process');
const path = require('path');

// 获取Electron可执行文件路径
const electronPath = require('electron');
const mainScript = path.join(__dirname, 'electron', 'main.cjs');

console.log('Starting Electron...');
console.log('Electron path:', electronPath);
console.log('Main script:', mainScript);

// 启动Electron
const electronProcess = spawn(electronPath, [mainScript], {
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_ENV: 'development'
  }
});

electronProcess.on('close', (code) => {
  console.log(`Electron exited with code ${code}`);
  process.exit(code);
});

electronProcess.on('error', (error) => {
  console.error('Failed to start Electron:', error);
  process.exit(1);
});
