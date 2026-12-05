import {api, items} from '../../command-centre/src/shared/api.js';
import {mountSitePlan} from '../../command-centre/src/shared/sitePlan.js';
import {selectionLabel} from '../../command-centre/src/shared/mapLink.js';

export function mountOverview(host, onPick, explore) {
  host.innerHTML = `<div class="sp-wrap"><header><h1>Farm site plan</h1>
    <button type="button" class="sp-explore">Explore in 3D</button></header>
    <div class="sp-map"></div><p class="sp-status" role="status"></p><output aria-label="Selected equipment"></output></div>`;
  host.querySelector('button').onclick = explore;
  const map = mountSitePlan(host.querySelector('.sp-map'), onPick);
  const status = host.querySelector('.sp-status'), details = host.querySelector('output');
  let inverters = {}, incidents = [], timer, generation = 0;
  async function refresh(version) {
    if (!document.hidden) {
      const [devices, cases] = await Promise.allSettled([api.invertersRealtime(),api.incidents({status:'open'})]);
      if (generation !== version) return;
      if (devices.status === 'fulfilled') inverters = Object.fromEntries(items(devices.value).map(r => [r.device_id || r.id,r]));
      if (cases.status === 'fulfilled') incidents = items(cases.value);
      map.update(inverters,incidents);
      status.textContent = devices.status === 'rejected' || cases.status === 'rejected'
        ? 'Live readings could not refresh. Retrying…'
        : incidents.length ? '' : 'No active incidents.';
    }
    timer = setTimeout(() => refresh(version), 10000);
  }
  function select(info) {
    map.select(info);
    details.textContent = selectionLabel(info);
  }
  return {
    select,
    show(info) {clearTimeout(timer); select(info); void refresh(++generation);},
    stop() {generation++; clearTimeout(timer);},
  };
}
