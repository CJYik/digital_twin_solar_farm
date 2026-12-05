// The browser for the e2e tests: Chromium on the machine's GPU. The default headless shell renders WebGL in
// software, where one realistic farm takes ~35 s to build and two on one page freeze it for over a minute;
// on the GPU the same pages are ready in seconds, as in a presenter's Chrome.
import { chromium } from 'playwright';
const angle = process.platform === 'darwin' ? ['--use-angle=metal'] : process.platform === 'win32' ? ['--use-angle=d3d11'] : [];
export const launch = () => chromium.launch({ channel: 'chromium', args: [...angle, '--ignore-gpu-blocklist', '--enable-gpu'] })
  .catch(() => chromium.launch());
