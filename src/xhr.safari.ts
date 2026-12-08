(function() {
   // Same as STORED_GRAPHQL_DATA in constants.ts. Inlined because Safari injects this file
   // as a classic script, which cannot load the shared chunk an import would create.
   const STORED_GRAPHQL_DATA = /xdt_api__v1__(feed__reels_media|clips__(home|user)__connection_v2)/;
   const SAFARI_INSTAGRAM_XHR_MSG = 'safari-ig-dl-xhr-msg';

   const safariOldXHROpen = window.XMLHttpRequest.prototype.open;

   window.XMLHttpRequest.prototype.open = function (method, url) {
      if (method === 'GET' && typeof url === 'string') {
         if (url.includes('/api/v1/feed/reels_media/?reel_ids=')) {
            this.addEventListener('load', function () {
               window.postMessage({
                  type: SAFARI_INSTAGRAM_XHR_MSG,
                  payload: { data: this.responseText, api: '/api/v1/feed/reels_media/?reel_ids=' }
               }, '*');
            });
         }
      }

      if (method === 'POST') {
         switch (url) {
            case '/ajax/bulk-route-definitions/':
            case 'https://www.instagram.com/ajax/bulk-route-definitions/':
               this.addEventListener('load', async function () {
                  try {
                     const {
                        payload: { payloads },
                     } = JSON.parse(this.responseText.split(/\s*for\s+\(;;\);\s*/)[1]);
                     for (const [key, value] of Object.entries(payloads)) {
                        if (key.startsWith('/stories/')) {
                           window.postMessage({
                              type: SAFARI_INSTAGRAM_XHR_MSG,
                              payload: {
                                 msgType: 'stories',
                                 data: {
                                    username: key.split('/')[2],
                                    // @ts-expect-error value is unknown
                                    user_id: value.result.exports.rootView.props.user_id,
                                 },
                              }
                           }, '*');
                        }
                     }
                  } catch {}
               });
               break;
            case '/ajax/route-definition/':
            case 'https://www.threads.com/ajax/route-definition/':
               this.addEventListener('load', function () {
                  window.postMessage({
                     type: SAFARI_INSTAGRAM_XHR_MSG,
                     payload: {
                        msgType: 'threads_searchResults',
                        data: this.responseText,
                     }
                  }, '*');
               });
               break;
            case '/graphql/query':
            case 'https://www.instagram.com/graphql/query':
               this.addEventListener('load', function () {
                  if (STORED_GRAPHQL_DATA.test(this.responseText)) {
                     window.postMessage({
                        type: SAFARI_INSTAGRAM_XHR_MSG,
                        payload: { api: 'https://www.instagram.com/graphql/query', data: this.responseText }
                     }, '*');
                  }

                  try {
                     const data = JSON.parse(this.responseText);
                     // Threads
                     if (Array.isArray(data.data?.feedData?.edges)) {
                        window.postMessage({
                           type: SAFARI_INSTAGRAM_XHR_MSG,
                           payload: {
                              msgType: 'threads',
                              data: data.data.feedData.edges
                                 .map(
                                    (i: any) =>
                                       i.node?.text_post_app_thread?.thread_items || i.node?.thread_items || i.text_post_app_thread?.thread_items
                                 )
                                 .flat(),
                           }
                        }, '*');
                     }
                     if (Array.isArray(data.data?.mediaData?.edges)) {
                        window.postMessage({
                           type: SAFARI_INSTAGRAM_XHR_MSG,
                           payload: {
                              msgType: 'threads',
                              data: data.data.mediaData.edges.map((i: any) => i.node.thread_items).flat(),
                           }
                        }, '*');
                     }
                     if (Array.isArray(data.data?.data?.edges)) {
                        window.postMessage({
                           type: SAFARI_INSTAGRAM_XHR_MSG,
                           payload: {
                              msgType: 'threads',
                              data: data.data.data.edges.map((i: any) => i.node.thread_items).flat(),
                           }
                        }, '*');
                     }
                     if (Array.isArray(data.data?.results?.edges)) {
                        window.postMessage({
                           type: SAFARI_INSTAGRAM_XHR_MSG,
                           payload: {
                              msgType: 'threads',
                              data: data.data.results.edges.map((i: any) => i.node.thread_items).flat(),
                           }
                        }, '*');
                     }
                     if (typeof data.data?.replyPost === 'object') {
                        window.postMessage({
                           type: SAFARI_INSTAGRAM_XHR_MSG,
                           payload: {
                              msgType: 'threads',
                              data: [data.data.replyPost],
                           }
                        }, '*');
                     }
                     if (Array.isArray(data.data?.searchResults?.edges)) {
                        window.postMessage({
                           type: SAFARI_INSTAGRAM_XHR_MSG,
                           payload: {
                              msgType: 'threads',
                              data: data.data.searchResults.edges.map((i: any) => i.node.thread.thread_items).flat(),
                           }
                        }, '*');
                     }
                  } catch (error) {
                     console.log(error);
                  }
               });
               break;
            case 'https://www.instagram.com/api/graphql':
            case 'https://www.threads.com/graphql/query':
            case '/api/graphql':
               this.addEventListener('load', function () {
                  if (STORED_GRAPHQL_DATA.test(this.responseText)) {
                     window.postMessage({
                        type: SAFARI_INSTAGRAM_XHR_MSG,
                        payload: { api: 'https://www.instagram.com/api/graphql', data: this.responseText }
                     }, '*');
                  }
               });
               break;
            default:
               break;
         }
      }

      // eslint-disable-next-line prefer-rest-params
      return safariOldXHROpen.apply(this, [].slice.call(arguments) as any);
   };
})();
