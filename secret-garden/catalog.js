import {createCollection} from '../article-keepsakes.js';

let pending;
export function loadCatalog() {
  if (!pending) pending=fetch('/data/articles-manifest.json',{cache:'no-cache'})
    .then(response=>{
      if (!response.ok) throw Error('Unavailable');
      return response.json();
    })
    .then(manifest=>({
      collection:createCollection(manifest),
      halls:manifest.halls,
      domains:new Map(manifest.articles.map(a=>[a.slug,a.domains]))
    }))
    .catch(error=>{pending=undefined;throw error;});
  return pending;
}
