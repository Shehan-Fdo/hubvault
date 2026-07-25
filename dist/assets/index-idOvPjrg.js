(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),e.crossOrigin===`use-credentials`?t.credentials=`include`:e.crossOrigin===`anonymous`?t.credentials=`omit`:t.credentials=`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e=new class{constructor(){this.accessToken=localStorage.getItem(`hf_access_token`)||``,this.repoName=localStorage.getItem(`hf_repo_name`)||``,this.passphrase=sessionStorage.getItem(`vault_passphrase`)||``,this.isVaultUnlocked=!1,this.files=[],this.loading=!1,this.error=null,this.currentCategory=`all`,this.searchQuery=``,this.viewMode=localStorage.getItem(`view_mode`)||`grid`,this.selectedFile=null,this.isUploading=!1,this.listeners=[]}subscribe(e){return this.listeners.push(e),()=>{this.listeners=this.listeners.filter(t=>t!==e)}}notify(){this.listeners.forEach(e=>e(this))}setCredentials(e,t){this.accessToken=e,this.repoName=t,localStorage.setItem(`hf_access_token`,e),localStorage.setItem(`hf_repo_name`,t),this.notify()}setPassphrase(e){this.passphrase=e,e?(this.isVaultUnlocked=!0,sessionStorage.setItem(`vault_passphrase`,e)):(this.isVaultUnlocked=!1,sessionStorage.removeItem(`vault_passphrase`)),this.notify()}setFiles(e){this.files=e,this.loading=!1,this.notify()}setCategory(e){this.currentCategory=e,this.notify()}setSearchQuery(e){this.searchQuery=e,this.notify()}setViewMode(e){this.viewMode=e,localStorage.setItem(`view_mode`,e),this.notify()}setSelectedFile(e){this.selectedFile=e,this.notify()}setLoading(e){this.loading=e,this.notify()}setError(e){this.error=e,this.notify()}getFilteredFiles(){return this.files.filter(e=>{if(!e.name.toLowerCase().includes(this.searchQuery.toLowerCase()))return!1;if(this.currentCategory===`all`)return!0;let t=(e.name.endsWith(`.enc`)?e.name.slice(0,-4):e.name).split(`.`).pop().toLowerCase();return this.currentCategory===`image`?[`jpg`,`jpeg`,`png`,`gif`,`svg`,`webp`,`bmp`,`ico`].includes(t):this.currentCategory===`document`?[`pdf`,`doc`,`docx`,`txt`,`md`,`csv`,`xlsx`,`pptx`,`json`,`log`].includes(t):this.currentCategory===`media`?[`mp3`,`wav`,`ogg`,`flac`,`mp4`,`webm`,`mkv`,`mov`,`avi`].includes(t):this.currentCategory===`code`?[`js`,`ts`,`jsx`,`tsx`,`html`,`css`,`py`,`java`,`cpp`,`c`,`go`,`rs`,`php`,`rb`,`sh`,`sql`,`yaml`,`yml`].includes(t):this.currentCategory===`other`})}},t=Object.defineProperty,n=(e,n,r)=>n in e?t(e,n,{enumerable:!0,configurable:!0,writable:!0,value:r}):e[n]=r,r=(e,t,r)=>(n(e,typeof t==`symbol`?t:t+``,r),r),i=`modulepreload`,a=function(e){return`/`+e},o={},s=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e=document.getElementsByTagName(`link`),s=document.querySelector(`meta[property=csp-nonce]`),c=s?.nonce||s?.getAttribute(`nonce`);function l(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}r=l(t.map(t=>{if(t=a(t,n),t in o)return;o[t]=!0;let r=t.endsWith(`.css`),s=r?`[rel="stylesheet"]`:``;if(n)for(let n=e.length-1;n>=0;n--){let i=e[n];if(i.href===t&&(!r||i.rel===`stylesheet`))return}else if(document.querySelector(`link[href="${t}"]${s}`))return;let l=document.createElement(`link`);if(l.rel=r?`stylesheet`:i,r||(l.as=`script`),l.crossOrigin=``,l.href=t,c&&l.setAttribute(`nonce`,c),document.head.appendChild(l),r)return new Promise((e,n)=>{l.addEventListener(`load`,e),l.addEventListener(`error`,()=>n(Error(`Unable to preload CSS for ${t}`)))})}))}function s(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&s(e.reason);return e().catch(s)})},c=`https://huggingface.co`;async function l(e,t){let n=new u(e.url,e.status,e.headers.get(`X-Request-Id`)??t?.requestId);n.message=`Api error with status ${n.statusCode}${t?.message?`. ${t.message}`:``}`;let r=[`URL: ${n.url}`,n.requestId?`Request ID: ${n.requestId}`:void 0].filter(Boolean).join(`. `);if(e.headers.get(`Content-Type`)?.startsWith(`application/json`)){let t=await e.json();n.message=t.error||t.message||n.message,n.data=t}else n.data={message:await e.text()};throw n.message+=`. ${r}`,n}var u=class extends Error{constructor(e,t,n,i){super(i),r(this,`statusCode`),r(this,`url`),r(this,`requestId`),r(this,`data`),this.statusCode=t,this.requestId=n,this.url=e}},d=class extends Error{};function f(e){if(!(!e||e.accessToken===void 0||e.accessToken===null)&&!e.accessToken.startsWith(`hf_`))throw TypeError(`Your access token must start with 'hf_'`)}function p(e,t){return t?Array(t-e).fill(0).map((t,n)=>e+n):Array(e).fill(0).map((e,t)=>t)}function m(e,t){if(isNaN(t)||t<1)throw RangeError(`Invalid chunk size: `+t);return e.length?e.length<=t?[e]:p(Math.ceil(e.length/t)).map(n=>e.slice(n*t,(n+1)*t)):[]}async function h(e,t){let n=[],r=new Set,i=0;for(let a of e){let e=i++,o=a().then(t=>{n[e]=t,r.delete(o)});r.add(o),r.size>=t&&await Promise.race(r)}return await Promise.all(r),n}async function g(e,t){let n=[];for await(let r of e){let e=r().then(()=>{n.splice(n.indexOf(e),1)});n.push(e),n.length>=t&&await Promise.race(n)}await Promise.all(n)}async function*_(e){let t=[];function n(){let e,n,r=new Promise((t,r)=>{e=t,n=r});t.push({p:r,resolve:e,reject:n})}n();let r=Promise.resolve().then(()=>e(e=>{var r;n(),(r=t.at(-2))==null||r.resolve({done:!1,value:e})},e=>{var r;n(),(r=t.at(-2))==null||r.resolve({done:!0,value:e})},e=>t.shift()?.reject(e))).catch(e=>t.shift()?.reject(e));for(;;){let e=t[0];if(!e)throw Error(`Logic error in eventGenerator, promises should never be empty`);let n=await e.p;if(t.shift(),n.done)return await r,n.value;yield n.value}throw Error(`Unreachable`)}function v(e){if(globalThis.Buffer)return globalThis.Buffer.from(e).toString(`hex`);{let t=[];return e.forEach(e=>{t.push(e.toString(16).padStart(2,`0`))}),t.join(``)}}var y=typeof window<`u`&&window.document!==void 0,ee=typeof self==`object`&&self.constructor&&self.constructor.name===`DedicatedWorkerGlobalScope`,b=!(!y&&!ee);async function x(){let e=await s(()=>import(`./sha256-wrapper-2GO3XT7J-CxOeFi9r.js`),[]);return URL.createObjectURL(new Blob([e.createSHA256WorkerCode()]))}var S=[],C=new Set,w,T=new Promise(e=>{w=e});async function te(e){{let e=S.pop();if(e)return C.add(e),e}if(!e){let e=new Worker(await x());return C.add(e),e}if(e<=0)throw TypeError(`Invalid webworker pool size: `+e);for(;C.size>=e;)await T;let t=new Worker(await x());return C.add(t),t}async function ne(e,t){if(!t)return E(e);C.delete(e),S.push(e);let n=w;T=new Promise(e=>{w=e}),n()}function E(e){C.delete(e),e.terminate();let t=w;T=new Promise(e=>{w=e}),t()}async function*D(e,t){var n;yield 0;let r=typeof t?.useWebWorker==`object`&&t?.useWebWorker.minSize!==void 0?t.useWebWorker.minSize:1e7;if(e.size<r&&globalThis.crypto?.subtle){let t=v(new Uint8Array(await globalThis.crypto.subtle.digest(`SHA-256`,e instanceof Blob?await e.arrayBuffer():e)));return yield 1,t}if(b){if(t?.useWebWorker)try{let n=typeof t?.useWebWorker==`object`?t.useWebWorker.poolSize:void 0,r=await te(n);return yield*_((i,a,o)=>{r.addEventListener(`message`,e=>{var s;if(e.data.sha256)ne(r,n),a(e.data.sha256);else if(e.data.progress){i(e.data.progress);try{(s=t.abortSignal)==null||s.throwIfAborted()}catch(e){E(r),o(e)}}else E(r),o(e)}),r.addEventListener(`error`,e=>{E(r),o(e.error)}),r.postMessage({file:e})})}catch(e){console.warn(`Failed to use web worker for sha256`,e)}k||=await s(()=>import(`./sha256-wrapper-2GO3XT7J-CxOeFi9r.js`),[]);let r=await k.createSHA256();r.init();let i=e.stream().getReader(),a=e.size,o=0;for(;;){let{done:e,value:s}=await i.read();if(e)break;r.update(s),o+=s.length,yield o/a,(n=t?.abortSignal)==null||n.throwIfAborted()}return r.digest(`hex`)}return O||=await s(()=>import(`./sha256-node-TNZ2WHTI-BsMou82Q.js`),[]),yield*O.sha256Node(e,{abortSignal:t?.abortSignal})}var O,k;function A(e){if(typeof e!=`string`)return e;if(e.startsWith(`model/`)||e.startsWith(`models/`))throw TypeError(`A repo designation for a model should not start with 'models/', directly specify the model namespace / name`);if(e.startsWith(`space/`))throw TypeError(`Spaces should start with 'spaces/', plural, not 'space/'`);if(e.startsWith(`dataset/`))throw TypeError(`Datasets should start with 'dataset/', plural, not 'dataset/'`);let t=e.split(`/`).length-1;if(e.startsWith(`spaces/`)){if(t!==2)throw TypeError(`Space Id must include namespace and name of the space`);return{type:`space`,name:e.slice(7)}}if(e.startsWith(`datasets/`)){if(t>2)throw TypeError(`Too many slashes in repo designation: `+e);return{type:`dataset`,name:e.slice(9)}}if(t>1)throw TypeError(`Too many slashes in repo designation: `+e);return{type:`model`,name:e}}var j=class extends Blob{constructor(e,t,n,i,a,o){super([]),r(this,`url`),r(this,`start`),r(this,`end`),r(this,`contentType`),r(this,`full`),r(this,`fetch`),this.url=e,this.start=t,this.end=n,this.contentType=i,this.full=a,this.fetch=o}static async create(e,t){let n=t?.fetch??fetch,r=await n(e,{method:`HEAD`}),i=Number(r.headers.get(`content-length`)),a=r.headers.get(`content-type`)||``;return r.headers.get(`accept-ranges`)!==`bytes`||i<(t?.cacheBelow??1e6)?await(await n(e)).blob():new j(e,0,i,a,!0,n)}get size(){return this.end-this.start}get type(){return this.contentType}slice(e=0,t=this.size){return new j(this.url,this.start+e,Math.min(this.start+t,this.end),this.contentType,e===0&&t===this.size?this.full:!1,this.fetch)}async arrayBuffer(){return(await this.fetchRange()).arrayBuffer()}async text(){return(await this.fetchRange()).text()}stream(){let e=new TransformStream;return this.fetchRange().then(t=>t.body?.pipeThrough(e)).catch(t=>e.writable.abort(t.message)),e.readable}fetchRange(){let e=this.fetch;return this.full?e(this.url):e(this.url,{headers:{Range:`bytes=${this.start}-${this.end-1}`}})}};async function re(e,t){if(e.protocol===`http:`||e.protocol===`https:`)return j.create(e,{fetch:t?.fetch});if(b)throw TypeError(`Unsupported URL protocol "${e.protocol}"`);if(e.protocol===`file:`){let{FileBlob:t}=await s(async()=>{let{FileBlob:e}=await import(`./FileBlob-7MRLQ6TG-DkDcPenF.js`);return{FileBlob:e}},[]);return t.create(e)}throw TypeError(`Unsupported URL protocol "${e.protocol}"`)}function M(e){if(globalThis.Buffer)return globalThis.Buffer.from(e).toString(`base64`);{let t=[];return e.forEach(e=>{t.push(String.fromCharCode(e))}),globalThis.btoa(t.join(``))}}var ie=5,N=5,ae=5;function P(e){let t=e.operation===`addOrUpdate`;if(t&&!(e.content instanceof Blob))throw TypeError(`Precondition failed: op.content should be a Blob`);return t}async function*oe(e){f(e.credentials);let t=A(e.repo);yield{event:`phase`,phase:`preuploading`};let n=new Map,r=new AbortController,i=r.signal;i.throwIfAborted||=()=>{if(i.aborted)throw new DOMException(`Aborted`,`AbortError`)},e.abortSignal&&e.abortSignal.addEventListener(`abort`,()=>r.abort());try{let r=await Promise.all(e.operations.map(async t=>{if(t.operation!==`addOrUpdate`)return t;if(!(t.content instanceof URL))return{...t,content:t.content};let n=await re(t.content,{fetch:e.fetch});return i?.throwIfAborted(),{...t,content:n}})),a=r.filter(P).find(e=>e.path===`.gitattributes`)?.content;for(let o of m(r.filter(P),100)){let r={gitAttributes:a&&await a.text(),files:await Promise.all(o.map(async e=>({path:e.path,size:e.content.size,sample:M(new Uint8Array(await e.content.slice(0,512).arrayBuffer()))})))};i?.throwIfAborted();let s=await(e.fetch??fetch)(`${e.hubUrl??c}/api/${t.type}s/${t.name}/preupload/${encodeURIComponent(e.branch??`main`)}`+(e.isPullRequest?`?create_pr=1`:``),{method:`POST`,headers:{...e.credentials&&{Authorization:`Bearer ${e.credentials.accessToken}`},"Content-Type":`application/json`},body:JSON.stringify(r),signal:i});if(!s.ok)throw await l(s);let u=await s.json();for(let e of u.files)e.uploadMode===`lfs`&&n.set(e.path,null)}yield{event:`phase`,phase:`uploadingLargeFiles`};for(let a of m(r.filter(P).filter(e=>n.has(e.path)),100)){let r=yield*_((t,r,o)=>h(a.map(r=>async()=>{let a=D(r.content,{useWebWorker:e.useWebWorkers,abortSignal:i}),o;do o=await a.next(),o.done||t({event:`fileProgress`,path:r.path,progress:o.value,state:`hashing`});while(!o.done);let s=o.value;return n.set(r.path,o.value),s}),ie).then(r,o));i?.throwIfAborted();let o={operation:`upload`,transfers:[`basic`,`multipart`],hash_algo:`sha_256`,...!e.isPullRequest&&{ref:{name:e.branch??`main`}},objects:a.map((e,t)=>({oid:r[t],size:e.content.size}))},s=await(e.fetch??fetch)(`${e.hubUrl??c}/${t.type===`model`?``:t.type+`s/`}${t.name}.git/info/lfs/objects/batch`,{method:`POST`,headers:{...e.credentials&&{Authorization:`Bearer ${e.credentials.accessToken}`},Accept:`application/vnd.git-lfs+json`,"Content-Type":`application/vnd.git-lfs+json`},body:JSON.stringify(o),signal:i});if(!s.ok)throw await l(s);let f=await s.json(),p=s.headers.get(`X-Request-Id`)||void 0,m=new Map(a.map((e,t)=>[r[t],e]));yield*_((t,n,o)=>g(f.objects.map(n=>async()=>{let o=m.get(n.oid);if(!o)throw new d(`Unrequested object ID in response`);if(i?.throwIfAborted(),n.error){let e=`Error while doing LFS batch call for ${a[r.indexOf(n.oid)].path}: ${n.error.message}${p?` - Request ID: ${p}`:``}`;throw new u(s.url,n.error.code,p,e)}if(!n.actions?.upload){t({event:`fileProgress`,path:o.path,progress:1,state:`uploading`});return}t({event:`fileProgress`,path:o.path,progress:0,state:`uploading`});let c=o.content,f=n.actions.upload.header;if(f?.chunk_size){let s=parseInt(f.chunk_size),u=n.actions.upload.href,d=Object.keys(f).filter(e=>/^[0-9]+$/.test(e));if(d.length!==Math.ceil(c.size/s))throw Error(`Invalid server response to upload large LFS file, wrong number of parts`);let m={oid:n.oid,parts:d.map(e=>({partNumber:+e,etag:``}))},h=e=>t({event:`fileProgress`,path:o.path,progress:e,state:`uploading`});await g(d.map(t=>async()=>{i?.throwIfAborted();let u=parseInt(t)-1,g=c.slice(u*s,(u+1)*s),_=await(e.fetch??fetch)(f[t],{method:`PUT`,body:g instanceof j&&b?await g.arrayBuffer():g,signal:i,progressHint:{path:o.path,part:u,numParts:d.length,progressCallback:h}});if(!_.ok)throw await l(_,{requestId:p,message:`Error while uploading part ${t} of ${a[r.indexOf(n.oid)].path} to LFS storage`});let v=_.headers.get(`ETag`);if(!v)throw Error(`Cannot get ETag of part during multipart upload`);m.parts[Number(t)-1].etag=v}),ae),i?.throwIfAborted();let _=await(e.fetch??fetch)(u,{method:`POST`,body:JSON.stringify(m),headers:{Accept:`application/vnd.git-lfs+json`,"Content-Type":`application/vnd.git-lfs+json`},signal:i});if(!_.ok)throw await l(_,{requestId:p,message:`Error completing multipart upload of ${a[r.indexOf(n.oid)].path} to LFS storage`});t({event:`fileProgress`,path:o.path,progress:1,state:`uploading`})}else{let s=await(e.fetch??fetch)(n.actions.upload.href,{method:`PUT`,headers:{...p?{"X-Request-Id":p}:void 0},body:c instanceof j&&b?await c.arrayBuffer():c,signal:i,progressHint:{path:o.path,progressCallback:e=>t({event:`fileProgress`,path:o.path,progress:e,state:`uploading`})}});if(!s.ok)throw await l(s,{requestId:p,message:`Error while uploading ${a[r.indexOf(n.oid)].path} to LFS storage`});t({event:`fileProgress`,path:o.path,progress:1,state:`uploading`})}}),N).then(n,o))}return i?.throwIfAborted(),yield{event:`phase`,phase:`committing`},yield*_(async(a,o,s)=>(e.fetch??fetch)(`${e.hubUrl??c}/api/${t.type}s/${t.name}/commit/${encodeURIComponent(e.branch??`main`)}`+(e.isPullRequest?`?create_pr=1`:``),{method:`POST`,headers:{...e.credentials&&{Authorization:`Bearer ${e.credentials.accessToken}`},"Content-Type":`application/x-ndjson`},body:[{key:`header`,value:{summary:e.title,description:e.description,parentCommit:e.parentCommit}},...await Promise.all(r.map(e=>{if(P(e)){let t=n.get(e.path);if(t)return{key:`lfsFile`,value:{path:e.path,algo:`sha256`,size:e.content.size,oid:t}}}return se(e)}))].map(e=>JSON.stringify(e)).join(`
`),signal:i,progressHint:{progressCallback:e=>{for(let t of r)P(t)&&!n.has(t.path)&&a({event:`fileProgress`,path:t.path,progress:e,state:`uploading`})}}}).then(async e=>{if(!e.ok)throw await l(e);let t=await e.json();o({pullRequestUrl:t.pullRequestUrl,commit:{oid:t.commitOid,url:t.commitUrl},hookOutput:t.hookOutput})}).catch(s))}catch(e){throw r.abort(),e}}async function F(e){let t=oe(e),n=await t.next();for(;!n.done;)n=await t.next();return n.value}async function se(e){switch(e.operation){case`addOrUpdate`:return{key:`file`,value:{content:M(new Uint8Array(await e.content.arrayBuffer())),path:e.path,encoding:`base64`}};case`delete`:return{key:`deletedFile`,value:{path:e.path}};default:throw TypeError(`Unknown operation: `+e.operation)}}async function ce(e){f(e.credentials);let t=A(e.repo),[n,r]=t.name.split(`/`);if(!n||!r)throw TypeError(`"${t.name}" is not a fully qualified repo name. It should be of the form "{namespace}/{repoName}".`);let i=await(e.fetch??fetch)(`${e.hubUrl??c}/api/repos/create`,{method:`POST`,body:JSON.stringify({name:r,private:e.private,organization:n,license:e.license,...t.type===`space`?{type:`space`,sdk:`static`}:{type:t.type},files:e.files?await Promise.all(e.files.map(async e=>({encoding:`base64`,path:e.path,content:M(new Uint8Array(e.content instanceof Blob?await e.content.arrayBuffer():e.content))}))):void 0}),headers:{Authorization:`Bearer ${e.credentials.accessToken}`,"Content-Type":`application/json`}});if(!i.ok)throw await l(i);return{repoUrl:(await i.json()).url}}function le(e){return F({credentials:e.credentials,repo:e.repo,operations:[{operation:`delete`,path:e.path}],title:e.commitTitle??`Delete ${e.path}`,description:e.commitDescription,hubUrl:e.hubUrl,branch:e.branch,isPullRequest:e.isPullRequest,parentCommit:e.parentCommit,fetch:e.fetch})}async function I(e){f(e.credentials);let t=A(e.repo),n=`${e.hubUrl??c}/${t.type===`model`?``:`${t.type}s/`}${t.name}/${e.raw?`raw`:`resolve`}/${encodeURIComponent(e.revision??`main`)}/${e.path}`,r=await(e.fetch??fetch)(n,{headers:{...e.credentials?{Authorization:`Bearer ${e.credentials.accessToken}`}:{},...e.range?{Range:`bytes=${e.range[0]}-${e.range[1]}`}:{}}});if(r.status===404&&r.headers.get(`X-Error-Code`)===`EntryNotFound`)return null;if(!r.ok)throw await l(r);return r}function L(e){return Object.fromEntries([...e.matchAll(/<(https?:[/][/][^>]+)>;\s+rel="([^"]+)"/g)].map(([,e,t])=>[t,e]))}async function*R(e){f(e.credentials);let t=A(e.repo),n=`${e.hubUrl||c}/api/${t.type}s/${t.name}/tree/${e.revision||`main`}${e.path?`/`+e.path:``}?recursive=${!!e.recursive}&expand=${!!e.expand}`;for(;n;){let t=await(e.fetch??fetch)(n,{headers:{accept:`application/json`,...e.credentials?{Authorization:`Bearer ${e.credentials.accessToken}`}:void 0}});if(!t.ok)throw await l(t);let r=await t.json();for(let e of r)yield e;let i=t.headers.get(`Link`);n=i?L(i).next:void 0}}function z(e){return F({credentials:e.credentials,repo:e.repo,operations:e.files.map(e=>({operation:`addOrUpdate`,path:e instanceof URL?e.pathname.split(`/`).at(-1)??`file`:`path`in e?e.path:e.name,content:`content`in e?e.content:e})),title:e.commitTitle??`Add ${e.files.length} files`,description:e.commitDescription,hubUrl:e.hubUrl,branch:e.branch,isPullRequest:e.isPullRequest,parentCommit:e.parentCommit,fetch:e.fetch,useWebWorkers:e.useWebWorkers,abortSignal:e.abortSignal})}async function B(e,t){if(!e||!t)throw Error(`Access Token and Repository Name are required.`);let n={type:`dataset`,name:t};try{let t=[];for await(let r of R({repo:n,accessToken:e,limit:1}))t.push(r);return{success:!0,created:!1}}catch(t){let r=t.message||``;if(r.includes(`404`)||r.includes(`Not Found`)||r.includes(`does not exist`))try{return await ce({repo:n,accessToken:e,private:!0}),{success:!0,created:!0}}catch(e){throw Error(`Failed to auto-create private repository: ${e.message}`)}throw Error(`Connection failed: ${t.message||`Invalid token or repository access`}`)}}async function V(e,t){let n={type:`dataset`,name:t},r=[];for await(let t of R({repo:n,accessToken:e,recursive:!0}))t.type===`file`&&!t.path.startsWith(`.git`)&&r.push({path:t.path,name:t.path.split(`/`).pop(),size:t.size||0,oid:t.oid||``,lfs:!!t.lfs});return r}async function H(e,t,n,r){await z({repo:{type:`dataset`,name:t},accessToken:e,files:[{path:n,content:r}],commitTitle:`Upload ${n} via Personal Storage`})}async function U(e,t,n){let r=await I({repo:{type:`dataset`,name:t},path:n,accessToken:e});if(!r||!r.ok)throw Error(`Failed to download file: ${r?r.statusText:`Network error`}`);return await r.arrayBuffer()}async function ue(e,t,n){await le({repo:{type:`dataset`,name:t},path:n,accessToken:e,commitTitle:`Delete ${n} via Personal Storage`})}function W(e,t=`info`,n=3500){let r=document.querySelector(`.toast-container`);r||(r=document.createElement(`div`),r.className=`toast-container`,document.body.appendChild(r));let i=document.createElement(`div`);i.className=`toast ${t}`,i.innerHTML=`
    <span style="font-weight: bold;">${{success:`✓`,error:`✕`,info:`ℹ`}[t]||`ℹ`}</span>
    <span>${e}</span>
  `,r.appendChild(i),setTimeout(()=>{i.style.opacity=`0`,i.style.transform=`translateX(100%)`,i.style.transition=`all 0.3s ease`,setTimeout(()=>i.remove(),300)},n)}function de(){let t=document.getElementById(`auth-modal`);t&&t.remove();let n=document.createElement(`div`);n.id=`auth-modal`,n.className=`modal-overlay ${e.accessToken?``:`open`}`,n.innerHTML=`
    <div class="modal-card">
      <div class="modal-header">
        <h2 class="modal-title">🔐 Storage Vault Setup</h2>
      </div>
      <form id="auth-form">
        <div class="form-group">
          <label for="input-hf-token">Hugging Face Access Token (Write Permission)</label>
          <input type="password" id="input-hf-token" placeholder="hf_xxxxxxxxxxxxxxxxxxxx" value="${e.accessToken}" required />
          <small style="color: var(--text-subtle); font-size: 0.75rem;">Get token from HF Settings -> Access Tokens</small>
        </div>

        <div class="form-group">
          <label for="input-repo-name">HF Dataset Repository Name</label>
          <input type="text" id="input-repo-name" placeholder="username/my-private-storage" value="${e.repoName}" required />
        </div>

        <div class="form-group">
          <label for="input-passphrase">Master Vault Encryption Passphrase</label>
          <input type="password" id="input-passphrase" placeholder="Enter secret encryption key" value="${e.passphrase}" />
          <small style="color: var(--text-subtle); font-size: 0.75rem;">Used locally for Web Crypto AES-256-GCM zero-knowledge encryption</small>
        </div>

        <div style="margin-top: 24px; display: flex; gap: 12px; justify-content: flex-end;">
          ${e.accessToken?`<button type="button" class="btn btn-secondary" id="btn-cancel-auth">Cancel</button>`:``}
          <button type="submit" class="btn btn-primary" id="btn-save-auth">Connect & Unlock Storage</button>
        </div>
      </form>
    </div>
  `,document.body.appendChild(n);let r=n.querySelector(`#auth-form`),i=n.querySelector(`#btn-cancel-auth`);i&&i.addEventListener(`click`,()=>{n.classList.remove(`open`)}),r.addEventListener(`submit`,async t=>{t.preventDefault();let r=n.querySelector(`#input-hf-token`).value.trim(),i=n.querySelector(`#input-repo-name`).value.trim(),a=n.querySelector(`#input-passphrase`).value,o=n.querySelector(`#btn-save-auth`);o.disabled=!0,o.innerText=`Connecting to Hugging Face...`;try{let t=await B(r,i);e.setCredentials(r,i),e.setPassphrase(a),t.created?W(`Private dataset repository created on Hugging Face!`,`success`):W(`Connected to Hugging Face dataset successfully!`,`success`),n.classList.remove(`open`),e.setLoading(!0);let o=await V(r,i);e.setFiles(o)}catch(e){W(e.message,`error`)}finally{o.disabled=!1,o.innerText=`Connect & Unlock Storage`}})}function G(){de();let e=document.getElementById(`auth-modal`);e&&e.classList.add(`open`)}function fe(t){t.innerHTML=`
    <div class="search-box">
      <span class="search-icon">🔍</span>
      <input type="text" id="global-search" placeholder="Search personal vault files..." value="${e.searchQuery}" />
    </div>

    <div class="nav-actions">
      <div id="repo-badge" class="badge-unlocked" style="font-size: 0.85rem; padding: 6px 12px; background: rgba(255,255,255,0.04); border-radius: var(--radius-full); border: 1px solid var(--border-color);">
        📦 ${e.repoName||`No Repo Connected`}
      </div>

      <button class="btn btn-secondary" id="btn-refresh" title="Refresh Files">
        🔄 Refresh
      </button>

      <button class="btn btn-secondary" id="btn-open-settings" title="Vault Settings">
        ⚙️ Settings
      </button>
    </div>
  `,t.querySelector(`#global-search`).addEventListener(`input`,t=>{e.setSearchQuery(t.target.value)}),t.querySelector(`#btn-open-settings`).addEventListener(`click`,()=>{G()}),t.querySelector(`#btn-refresh`).addEventListener(`click`,async()=>{if(!e.accessToken||!e.repoName){G();return}e.setLoading(!0);try{let t=await V(e.accessToken,e.repoName);e.setFiles(t),W(`Vault files refreshed`,`info`)}catch(t){W(`Refresh failed: ${t.message}`,`error`),e.setLoading(!1)}})}function K(e,t=2){if(e===0)return`0 B`;let n=1024,r=t<0?0:t,i=[`B`,`KB`,`MB`,`GB`,`TB`],a=Math.floor(Math.log(e)/Math.log(n));return parseFloat((e/n**+a).toFixed(r))+` `+i[a]}function q(e){return typeof e==`string`&&e.endsWith(`.enc`)}function J(e){return e?e.endsWith(`.enc`)?e.slice(0,-4):e:``}function Y(e){let t=J(e).toLowerCase(),n=t.substring(t.lastIndexOf(`.`)+1);return[`jpg`,`jpeg`,`png`,`gif`,`svg`,`webp`,`bmp`,`ico`].includes(n)?`image`:[`pdf`,`doc`,`docx`,`txt`,`md`,`csv`,`xlsx`,`pptx`,`json`,`log`].includes(n)?`document`:[`mp3`,`wav`,`ogg`,`flac`,`mp4`,`webm`,`mkv`,`mov`,`avi`].includes(n)?`media`:[`js`,`ts`,`jsx`,`tsx`,`html`,`css`,`py`,`java`,`cpp`,`c`,`go`,`rs`,`php`,`rb`,`sh`,`sql`,`yaml`,`yml`].includes(n)?`code`:`other`}var pe=1e5,me=256,X=16,Z=12;async function Q(e,t){let n=new TextEncoder,r=await crypto.subtle.importKey(`raw`,n.encode(e),{name:`PBKDF2`},!1,[`deriveKey`]);return crypto.subtle.deriveKey({name:`PBKDF2`,salt:t,iterations:pe,hash:`SHA-256`},r,{name:`AES-GCM`,length:me},!1,[`encrypt`,`decrypt`])}async function he(e,t){let n=crypto.getRandomValues(new Uint8Array(X)),r=crypto.getRandomValues(new Uint8Array(Z)),i=await Q(t,n),a=await crypto.subtle.encrypt({name:`AES-GCM`,iv:r},i,e),o=new Uint8Array(n.byteLength+r.byteLength+a.byteLength);return o.set(n,0),o.set(r,n.byteLength),o.set(new Uint8Array(a),n.byteLength+r.byteLength),o.buffer}async function ge(e,t){let n=new Uint8Array(e);if(n.byteLength<X+Z)throw Error(`Invalid encrypted payload size`);let r=n.slice(0,X),i=n.slice(X,X+Z),a=n.slice(X+Z),o=await Q(t,r);return await crypto.subtle.decrypt({name:`AES-GCM`,iv:i},o,a)}function _e(){let t=document.getElementById(`upload-modal`);t&&t.remove();let n=document.createElement(`div`);n.id=`upload-modal`,n.className=`modal-overlay`,n.innerHTML=`
    <div class="modal-card">
      <div class="modal-header">
        <h2 class="modal-title">⚡ Upload File to Personal Storage</h2>
        <button class="icon-btn" id="btn-close-upload">✕</button>
      </div>

      <form id="upload-form">
        <div class="form-group" style="flex-direction: row; align-items: center; justify-content: space-between; background: rgba(255,255,255,0.03); padding: 12px; border-radius: var(--radius-md); border: 1px solid var(--border-color);">
          <div>
            <div style="font-size: 0.9rem; font-weight: 600;">🔒 Enable End-to-End Encryption</div>
            <div style="font-size: 0.75rem; color: var(--text-subtle);">Encrypt file with AES-256-GCM before sending to HF</div>
          </div>
          <input type="checkbox" id="chk-encrypt" ${e.isVaultUnlocked?`checked`:``} style="width: 20px; height: 20px; cursor: pointer;" />
        </div>

        <div class="dropzone" id="dropzone" style="margin-top: 16px;">
          <input type="file" id="file-input" multiple style="display: none;" />
          <div style="font-size: 2.5rem; margin-bottom: 8px;">📤</div>
          <div style="font-weight: 600; font-size: 1rem;">Drag & Drop files here</div>
          <div style="font-size: 0.8rem; color: var(--text-subtle); margin-top: 4px;">or click to browse local files</div>
        </div>

        <div id="file-queue-list" style="margin-top: 16px; max-height: 150px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px;"></div>

        <div style="margin-top: 24px; display: flex; gap: 12px; justify-content: flex-end;">
          <button type="button" class="btn btn-secondary" id="btn-cancel-upload">Cancel</button>
          <button type="submit" class="btn btn-primary" id="btn-start-upload" disabled>Upload to HF Vault</button>
        </div>
      </form>
    </div>
  `,document.body.appendChild(n);let r=n.querySelector(`#dropzone`),i=n.querySelector(`#file-input`),a=n.querySelector(`#file-queue-list`),o=n.querySelector(`#btn-start-upload`),s=n.querySelector(`#btn-close-upload`),c=n.querySelector(`#btn-cancel-upload`),l=[],u=()=>{a.innerHTML=l.map((e,t)=>`
      <div style="display: flex; align-items: center; justify-content: space-between; background: rgba(15,23,42,0.8); padding: 8px 12px; border-radius: var(--radius-sm); font-size: 0.85rem;">
        <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 300px;">${e.name}</span>
        <button type="button" class="icon-btn remove-file" data-index="${t}" style="width: 24px; height: 24px;">✕</button>
      </div>
    `).join(``),o.disabled=l.length===0,a.querySelectorAll(`.remove-file`).forEach(e=>{e.addEventListener(`click`,e=>{let t=parseInt(e.currentTarget.dataset.index);l.splice(t,1),u()})})};r.addEventListener(`click`,()=>i.click()),i.addEventListener(`change`,e=>{l=[...l,...Array.from(e.target.files)],u()}),r.addEventListener(`dragover`,e=>{e.preventDefault(),r.classList.add(`dragover`)}),r.addEventListener(`dragleave`,()=>r.classList.remove(`dragover`)),r.addEventListener(`drop`,e=>{e.preventDefault(),r.classList.remove(`dragover`),e.dataTransfer.files.length&&(l=[...l,...Array.from(e.dataTransfer.files)],u())});let d=()=>n.classList.remove(`open`);s.addEventListener(`click`,d),c.addEventListener(`click`,d),n.querySelector(`#upload-form`).addEventListener(`submit`,async t=>{if(t.preventDefault(),!e.accessToken||!e.repoName){d(),G();return}let r=n.querySelector(`#chk-encrypt`).checked;if(r&&!e.passphrase){W(`Vault is locked! Set a passphrase to encrypt files.`,`error`),d(),G();return}o.disabled=!0,o.innerText=`Uploading...`;let i=0;for(let t of l)try{let n=await t.arrayBuffer(),a=t.name;r&&(n=await he(n,e.passphrase),a+=`.enc`);let o=new Blob([n]);await H(e.accessToken,e.repoName,a,o),i++}catch(e){W(`Failed uploading ${t.name}: ${e.message}`,`error`)}if(i>0){W(`Uploaded ${i} file(s) to Hugging Face!`,`success`),e.setLoading(!0);let t=await V(e.accessToken,e.repoName);e.setFiles(t)}d()})}function $(){_e();let e=document.getElementById(`upload-modal`);e&&e.classList.add(`open`)}function ve(t){let n=[{id:`all`,name:`All Files`,icon:`📁`},{id:`image`,name:`Photos & Images`,icon:`🖼️`},{id:`document`,name:`Documents`,icon:`📄`},{id:`media`,name:`Audio & Video`,icon:`🎵`},{id:`code`,name:`Code & Scripts`,icon:`💻`},{id:`other`,name:`Other Files`,icon:`📦`}],r=e.files.reduce((e,t)=>e+(t.size||0),0);t.innerHTML=`
    <div class="brand-logo">
      <div class="logo-icon">🤗</div>
      <div>
        <div class="logo-text">HF Storage</div>
        <div style="font-size: 0.7rem; color: var(--text-subtle);">Personal Cloud Vault</div>
      </div>
    </div>

    <div style="padding-top: 16px;">
      <button class="btn btn-primary" id="btn-sidebar-upload" style="width: 100%; justify-content: center;">
        ⚡ Upload New File
      </button>
    </div>

    <nav class="nav-menu">
      ${n.map(t=>`
        <button class="nav-item ${e.currentCategory===t.id?`active`:``}" data-category="${t.id}">
          <span>${t.icon}</span>
          <span>${t.name}</span>
        </button>
      `).join(``)}
    </nav>

    <div class="vault-widget">
      <div class="vault-header">
        <span>Vault Security</span>
        ${e.isVaultUnlocked?`<span class="badge-unlocked">🔓 E2EE Active</span>`:`<span class="badge-locked">🔒 Vault Locked</span>`}
      </div>
      <div style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 8px;">
        ${e.isVaultUnlocked?`AES-256-GCM Zero-Knowledge Key Loaded`:`Passphrase required for encrypted files`}
      </div>
      <button class="btn btn-secondary" id="btn-toggle-vault" style="width: 100%; padding: 6px 10px; font-size: 0.8rem;">
        ${e.isVaultUnlocked?`Lock Vault Key`:`Unlock Vault Key`}
      </button>

      <div style="margin-top: 16px; border-top: 1px solid var(--border-color); padding-top: 12px; font-size: 0.8rem; color: var(--text-subtle);">
        <div>Total Used Storage:</div>
        <div style="font-weight: 700; color: var(--text-main); font-size: 0.95rem; margin-top: 2px;">
          ${K(r)}
        </div>
      </div>
    </div>
  `,t.querySelectorAll(`.nav-item`).forEach(t=>{t.addEventListener(`click`,t=>{let n=t.currentTarget.dataset.category;e.setCategory(n)})}),t.querySelector(`#btn-sidebar-upload`).addEventListener(`click`,()=>{$()}),t.querySelector(`#btn-toggle-vault`).addEventListener(`click`,()=>{e.isVaultUnlocked?e.setPassphrase(``):G()})}async function ye(t){let n=document.getElementById(`preview-modal`);n&&n.remove();let r=document.createElement(`div`);r.id=`preview-modal`,r.className=`modal-overlay open`;let i=J(t.name),a=q(t.name),o=Y(t.name);r.innerHTML=`
    <div class="modal-card" style="max-width: 720px; width: 90%;">
      <div class="modal-header">
        <div style="display: flex; align-items: center; gap: 10px;">
          <h2 class="modal-title" style="font-size: 1.2rem;">${i}</h2>
          ${a?`<span class="lock-badge">🔒 Encrypted (AES-256)</span>`:``}
        </div>
        <button class="icon-btn" id="btn-close-preview">✕</button>
      </div>

      <div id="preview-body" style="min-height: 250px; display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(15,23,42,0.8); border-radius: var(--radius-md); border: 1px solid var(--border-color); padding: 20px; overflow: hidden; margin-bottom: 20px;">
        <div style="animation: spin 1s linear infinite; font-size: 2rem;">⌛</div>
        <div style="color: var(--text-muted); margin-top: 8px;">Fetching file from Hugging Face...</div>
      </div>

      <div style="display: flex; align-items: center; justify-content: space-between;">
        <div style="font-size: 0.85rem; color: var(--text-subtle);">
          Size: ${K(t.size)} | Path: ${t.path}
        </div>
        <div style="display: flex; gap: 10px;">
          <button class="btn btn-danger" id="btn-delete-file">🗑️ Delete</button>
          <button class="btn btn-primary" id="btn-download-file" disabled>💾 Download</button>
        </div>
      </div>
    </div>
  `,document.body.appendChild(r);let s=r.querySelector(`#preview-body`),c=r.querySelector(`#btn-download-file`),l=r.querySelector(`#btn-delete-file`);r.querySelector(`#btn-close-preview`).addEventListener(`click`,()=>r.remove());let u=null,d=null;try{if(u=await U(e.accessToken,e.repoName,t.path),a){if(!e.passphrase){s.innerHTML=`
          <div style="text-align: center;">
            <div style="font-size: 2.5rem; margin-bottom: 8px;">🔒</div>
            <h3 style="margin-bottom: 6px;">Encrypted File</h3>
            <p style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 16px;">Passphrase required to decrypt contents.</p>
            <button class="btn btn-primary" id="btn-unlock-pass">Unlock Vault Passphrase</button>
          </div>
        `,s.querySelector(`#btn-unlock-pass`).addEventListener(`click`,()=>{r.remove(),G()});return}try{d=await ge(u,e.passphrase)}catch{s.innerHTML=`
          <div style="text-align: center; color: var(--accent-rose);">
            <div style="font-size: 2.5rem; margin-bottom: 8px;">❌</div>
            <h3 style="margin-bottom: 6px;">Decryption Failed</h3>
            <p style="font-size: 0.85rem;">Incorrect vault passphrase or corrupted binary.</p>
          </div>
        `;return}}else d=u;be(s,d,o,i),c.disabled=!1,c.addEventListener(`click`,()=>{let e=new Blob([d]),t=URL.createObjectURL(e),n=document.createElement(`a`);n.href=t,n.download=i,n.click(),URL.revokeObjectURL(t)})}catch(e){s.innerHTML=`
      <div style="text-align: center; color: var(--accent-rose);">
        <div style="font-size: 2.5rem; margin-bottom: 8px;">⚠️</div>
        <h3>Error Loading File</h3>
        <p style="font-size: 0.85rem; margin-top: 4px;">${e.message}</p>
      </div>
    `}l.addEventListener(`click`,async()=>{if(confirm(`Are you sure you want to permanently delete "${t.name}" from Hugging Face?`)){l.disabled=!0,l.innerText=`Deleting...`;try{await ue(e.accessToken,e.repoName,t.path),W(`Deleted ${i}`,`success`),r.remove(),e.setLoading(!0);let n=await V(e.accessToken,e.repoName);e.setFiles(n)}catch(e){W(`Delete failed: ${e.message}`,`error`),l.disabled=!1,l.innerText=`🗑️ Delete`}}})}function be(e,t,n,r){let i={jpg:`image/jpeg`,jpeg:`image/jpeg`,png:`image/png`,gif:`image/gif`,webp:`image/webp`,svg:`image/svg+xml`,mp3:`audio/mpeg`,wav:`audio/wav`,ogg:`audio/ogg`,mp4:`video/mp4`,webm:`video/webm`,pdf:`application/pdf`},a=r.split(`.`).pop().toLowerCase(),o=i[a]||`application/octet-stream`;if(n===`image`){let n=new Blob([t],{type:o});e.innerHTML=`<img src="${URL.createObjectURL(n)}" alt="${r}" style="max-width: 100%; max-height: 380px; border-radius: var(--radius-sm); object-fit: contain;" />`}else if(n===`media`){let n=new Blob([t],{type:o}),r=URL.createObjectURL(n);[`mp4`,`webm`,`mov`].includes(a)?e.innerHTML=`<video controls src="${r}" style="max-width: 100%; max-height: 380px; border-radius: var(--radius-sm);"></video>`:e.innerHTML=`<audio controls src="${r}" style="width: 100%; max-width: 450px;"></audio>`}else if(n===`document`||n===`code`){let n=new TextDecoder(`utf-8`);try{e.innerHTML=`
        <pre style="width: 100%; max-height: 380px; overflow: auto; background: #090D16; padding: 14px; border-radius: var(--radius-sm); font-family: monospace; font-size: 0.85rem; color: #E2E8F0; text-align: left; white-space: pre-wrap;">${xe(n.decode(t))}</pre>
      `}catch{e.innerHTML=`<div style="color: var(--text-muted);">Binary file preview unavailable. Click Download to save file.</div>`}}else e.innerHTML=`
      <div style="text-align: center;">
        <div style="font-size: 3rem; margin-bottom: 8px;">📦</div>
        <div style="font-weight: 600; font-size: 1rem;">${r}</div>
        <div style="color: var(--text-muted); font-size: 0.85rem; margin-top: 4px;">Binary payload ready for download.</div>
      </div>
    `}function xe(e){return e.replace(/[&<>"']/g,function(e){return{"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#039;`}[e]})}function Se(t){if(!e.accessToken||!e.repoName){t.innerHTML=`
      <div style="text-align: center; padding: 60px 20px;">
        <div style="font-size: 3.5rem; margin-bottom: 16px;">🔑</div>
        <h2 style="font-family: var(--font-heading); font-size: 1.5rem; margin-bottom: 8px;">Vault Connection Required</h2>
        <p style="color: var(--text-muted); max-width: 420px; margin: 0 auto 24px;">
          Connect your Hugging Face Access Token and private Dataset repository to access your personal storage vault.
        </p>
        <button class="btn btn-primary" id="btn-connect-empty">Connect Hugging Face Storage</button>
      </div>
    `,t.querySelector(`#btn-connect-empty`).addEventListener(`click`,()=>G());return}if(e.loading){t.innerHTML=`
      <div style="text-align: center; padding: 80px 20px;">
        <div style="font-size: 2.5rem; margin-bottom: 16px; animation: spin 1s linear infinite; display: inline-block;">⌛</div>
        <div style="color: var(--text-muted);">Syncing with Hugging Face Vault...</div>
      </div>
    `;return}let n=e.getFilteredFiles();t.innerHTML=`
    <div class="dashboard-header">
      <div>
        <h1 class="view-title">
          ${e.currentCategory===`all`?`All Storage Files`:e.currentCategory.toUpperCase()+` Files`}
        </h1>
        <div style="font-size: 0.85rem; color: var(--text-subtle); margin-top: 4px;">
          ${n.length} item(s) found
        </div>
      </div>

      <div class="view-controls">
        <button class="icon-btn ${e.viewMode===`grid`?`active`:``}" id="btn-view-grid" title="Grid View">▦</button>
        <button class="icon-btn ${e.viewMode===`list`?`active`:``}" id="btn-view-list" title="List View">≡</button>
      </div>
    </div>

    ${n.length===0?`
      <div style="text-align: center; padding: 60px 20px; background: rgba(18,24,38,0.4); border-radius: var(--radius-lg); border: 1px dashed var(--border-color);">
        <div style="font-size: 3rem; margin-bottom: 12px;">📂</div>
        <h3 style="font-size: 1.2rem; margin-bottom: 6px;">No Files Found</h3>
        <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 20px;">Upload personal files to store them securely on Hugging Face.</p>
        <button class="btn btn-primary" id="btn-upload-empty">⚡ Upload First File</button>
      </div>
    `:`
      <div class="${e.viewMode===`grid`?`file-grid`:`file-list-container`}" style="${e.viewMode===`list`?`display: flex; flex-direction: column; gap: 8px;`:``}">
        ${n.map((t,n)=>{let r=q(t.name),i=J(t.name),a=Y(t.name),o={image:`🖼️`,document:`📄`,media:`🎵`,code:`💻`,other:`📦`}[a]||`📦`;return e.viewMode===`list`?`
              <div class="file-card file-card-item" data-index="${n}" style="flex-direction: row; align-items: center; justify-content: space-between; padding: 12px 18px;">
                <div style="display: flex; align-items: center; gap: 14px; overflow: hidden;">
                  <div class="file-icon ${a}" style="width: 36px; height: 36px; font-size: 1.1rem;">${o}</div>
                  <div>
                    <div class="file-name" style="font-size: 0.95rem;">${i}</div>
                    <div style="font-size: 0.75rem; color: var(--text-subtle);">${t.path}</div>
                  </div>
                </div>
                <div style="display: flex; align-items: center; gap: 16px;">
                  ${r?`<span class="lock-badge">🔒 AES-256</span>`:``}
                  <span style="font-size: 0.85rem; color: var(--text-subtle); width: 80px; text-align: right;">${K(t.size)}</span>
                </div>
              </div>
            `:`
            <div class="file-card file-card-item" data-index="${n}">
              <div class="file-card-top">
                <div class="file-icon ${a}">${o}</div>
                ${r?`<span class="lock-badge">🔒 AES-256</span>`:``}
              </div>

              <div>
                <div class="file-name" title="${i}">${i}</div>
                <div style="font-size: 0.75rem; color: var(--text-subtle); margin-top: 2px;">${t.path}</div>
              </div>

              <div class="file-meta">
                <span>${K(t.size)}</span>
                <span style="color: var(--accent-primary);">View →</span>
              </div>
            </div>
          `}).join(``)}
      </div>
    `}
  `;let r=t.querySelector(`#btn-view-grid`),i=t.querySelector(`#btn-view-list`);r&&i&&(r.addEventListener(`click`,()=>e.setViewMode(`grid`)),i.addEventListener(`click`,()=>e.setViewMode(`list`)));let a=t.querySelector(`#btn-upload-empty`);a&&a.addEventListener(`click`,()=>$()),t.querySelectorAll(`.file-card-item`).forEach(e=>{e.addEventListener(`click`,()=>{let t=n[parseInt(e.dataset.index)];ye(t)})})}function Ce(){let t=document.getElementById(`sidebar-container`),n=document.getElementById(`navbar-container`),r=document.getElementById(`main-content`),i=()=>{ve(t),fe(n),Se(r)};e.subscribe(()=>{i()}),i(),e.accessToken&&e.repoName?(e.setLoading(!0),V(e.accessToken,e.repoName).then(t=>{e.setFiles(t)}).catch(t=>{W(`Failed loading vault files: ${t.message}`,`error`),e.setLoading(!1)})):G()}document.addEventListener(`DOMContentLoaded`,Ce);