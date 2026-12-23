'use strict';

// Native Surge JSON response purifier replacing Loon-only http-response-jq rules.
// Fail-open by design: returns null on untouched/invalid payloads so Surge passes original body.
(function () {
  var ALLOWED_FEED_CARDS = {
    small_cover_v2: true,
    large_cover_single_v9: true,
    large_cover_v1: true
  };
  var BLOCKED_STORY_GOTOS = {
    vertical_ad_av: true,
    vertical_ad_live: true,
    vertical_ad_picture: true
  };
  var STORY_STRIP_FIELDS = [
    'story_cart_icon',
    'free_flow_toast',
    'image_infos',
    'course_info',
    'game_info'
  ];

  function transform(url, rawBody) {
    if (typeof url !== 'string' || typeof rawBody !== 'string' || !rawBody) return null;
    var obj;
    try {
      obj = JSON.parse(rawBody);
    } catch (e) {
      return null;
    }
    if (!obj || typeof obj !== 'object') return null;

    var u = url.toLowerCase();
    var changed = false;

    // 1. P2P tracker replacement: api.bilibili.com/x/pd-proxy/tracker?
    if (u.indexOf('/x/pd-proxy/tracker?') !== -1) {
      if (obj.data && typeof obj.data === 'object') {
        Object.keys(obj.data).forEach(function (k) {
          if (Array.isArray(obj.data[k])) {
            obj.data[k] = obj.data[k].map(function () { return 'stun.chat.bilibili.com:3478'; });
            changed = true;
          }
        });
      }
    }
    // 2. Live P2P tracker replacement: api.live.bilibili.com/xlive/open-interface/v2/tracker/conf?
    else if (u.indexOf('/xlive/open-interface/v2/tracker/conf?') !== -1) {
      if (obj.data && typeof obj.data === 'object') {
        obj.data.domains = ['wss://tracker.chat.bilibili.com'];
        changed = true;
      }
    }
    // 3. Splash show / event_list2: app.bilibili.com/x/v2/splash/(show|event/list2)?
    else if (u.indexOf('/x/v2/splash/show?') !== -1 || u.indexOf('/x/v2/splash/event/list2?') !== -1) {
      if (obj.data && typeof obj.data === 'object') {
        if (Object.prototype.hasOwnProperty.call(obj.data, 'show')) {
          obj.data.show = [];
          changed = true;
        }
        if (Object.prototype.hasOwnProperty.call(obj.data, 'event_list')) {
          obj.data.event_list = [];
          changed = true;
        }
      }
    }
    // 4. Vertical Story feed ad removal: app.bilibili.com/x/v2/feed/index/story?
    else if (u.indexOf('/x/v2/feed/index/story?') !== -1) {
      if (obj.data && Array.isArray(obj.data.items)) {
        obj.data.items = obj.data.items.filter(function (it) {
          if (!it || typeof it !== 'object') return false;
          if (it.ad_info != null) return false;
          var cg = typeof it.card_goto === 'string' ? it.card_goto : '';
          if (BLOCKED_STORY_GOTOS[cg] || cg.indexOf('ad') !== -1) return false;
          return true;
        }).map(function (it) {
          STORY_STRIP_FIELDS.forEach(function (f) {
            if (Object.prototype.hasOwnProperty.call(it, f)) delete it[f];
          });
          return it;
        });
        changed = true;
      }
    }
    // 5. Home recommendation feed ad/banner removal: app.bilibili.com/x/v2/feed/index?
    else if (u.indexOf('/x/v2/feed/index?') !== -1) {
      if (obj.data && Array.isArray(obj.data.items)) {
        var avItems = obj.data.items.filter(function (it) {
          return it && typeof it === 'object' &&
            it.banner_item == null &&
            it.ad_info == null &&
            it.card_goto === 'av';
        });
        var strictItems = avItems.filter(function (it) {
          return Boolean(ALLOWED_FEED_CARDS[it.card_type]);
        });
        // Fail-safe: if client introduces a new non-ad av card_type, never blank out a non-empty feed
        obj.data.items = (strictItems.length > 0 || avItems.length === 0) ? strictItems : avItems;
        changed = true;
      }
    }
    // 6. PGC season payment prompt removal: api.bilibili.com/pgc/view/v2/app/season?
    else if (u.indexOf('/pgc/view/v2/app/season?') !== -1) {
      if (obj.data && typeof obj.data === 'object' && Object.prototype.hasOwnProperty.call(obj.data, 'payment')) {
        delete obj.data.payment;
        changed = true;
      }
    }
    // 7. PGC channel tip & era banner removal: api.bilibili.com/pgc/page/channel?
    else if (u.indexOf('/pgc/page/channel?') !== -1) {
      if (obj.data && Array.isArray(obj.data.modules)) {
        obj.data.modules = obj.data.modules.filter(function (m) {
          return m && m.type !== 'TIP';
        }).map(function (m) {
          if (m.type === 'BANNER' && m.module_data && Array.isArray(m.module_data.items)) {
            m.module_data.items = m.module_data.items.filter(function (it) {
              var link = (it && typeof it.url === 'string') ? it.url : '';
              return link.indexOf('https://www.bilibili.com/blackboard/era/') !== 0;
            });
          }
          return m;
        });
        changed = true;
      }
    }
    // 8. Forced promotional skin removal: app.bilibili.com/x/resource/show/skin?
    else if (u.indexOf('/x/resource/show/skin?') !== -1) {
      if (obj.data && typeof obj.data === 'object' && Object.prototype.hasOwnProperty.call(obj.data, 'common_equip')) {
        delete obj.data.common_equip;
        changed = true;
      }
    }
    // 9. Account myinfo local VIP theme unlock (leaves real VIP accounts untouched)
    else if (u.indexOf('/x/v2/account/myinfo?') !== -1) {
      if (obj.data && obj.data.vip && typeof obj.data.vip === 'object' && obj.data.vip.status === 0) {
        obj.data.vip.status = 1;
        obj.data.vip.type = 2;
        obj.data.vip.due_date = 9005270400000;
        obj.data.vip.role = 15;
        changed = true;
      }
    }
    // 10. Live room feed / room info ad, banner & shopping card removal
    else if (u.indexOf('/xlive/app-interface/v2/index/feed?') !== -1 ||
             u.indexOf('/xlive/app-room/v1/index/getinfobyroom?') !== -1 ||
             u.indexOf('/xlive/app-room/v1/index/getinfobyuser?') !== -1) {
      if (obj.data && typeof obj.data === 'object') {
        var d = obj.data;
        delete d.play_together_info;
        delete d.play_together_info_v2;
        delete d.activity_banner_info;
        if (Array.isArray(d.function_card)) {
          d.function_card = d.function_card.map(function () { return null; });
        }
        if (d.new_tab_info && Array.isArray(d.new_tab_info.outer_list)) {
          d.new_tab_info.outer_list = d.new_tab_info.outer_list.filter(function (it) {
            return it && it.biz_id !== 33;
          });
        }
        if (Array.isArray(d.card_list)) {
          d.card_list = d.card_list.filter(function (it) {
            return it && it.card_type !== 'banner_v2' && it.card_type !== 'activity_card_v1';
          });
        }
        if (d.show_reserve_status) d.show_reserve_status = false;
        if (d.reserve_info && d.reserve_info.show_reserve_status) d.reserve_info.show_reserve_status = false;
        if (d.shopping_info && d.shopping_info.is_show) d.shopping_info.is_show = 0;
        changed = true;
      }
    }

    return changed ? JSON.stringify(obj) : null;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { transform: transform };
  }
  if (typeof $done === 'function') {
    var out = null;
    try {
      if (typeof $request !== 'undefined' && typeof $response !== 'undefined' && $response) {
        out = transform($request.url, $response.body);
      }
    } catch (e) {
      out = null;
    }
    $done(out !== null ? { body: out } : {});
  }
})();
