'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { transform } = require('./bilibili-json.js');

test('purifies home feed index items and removes ads/banners', () => {
  const input = JSON.stringify({
    code: 0,
    data: {
      items: [
        { card_goto: 'banner', banner_item: [{}] },
        { card_goto: 'ad_av', ad_info: { creative_id: 1 }, card_type: 'small_cover_v2' },
        { card_goto: 'av', card_type: 'small_cover_v2', title: 'clean-1' },
        { card_goto: 'av', card_type: 'large_cover_single_v9', title: 'clean-2' },
        { card_goto: 'live', card_type: 'small_cover_v2', title: 'promo-live' }
      ]
    }
  });
  const res = JSON.parse(transform('https://app.bilibili.com/x/v2/feed/index?build=92300100', input));
  assert.deepEqual(res.data.items.map(x => x.title), ['clean-1', 'clean-2']);
});

test('home feed fail-safe never blanks out non-ad av items if new card_type appears', () => {
  const input = JSON.stringify({
    code: 0,
    data: {
      items: [
        { card_goto: 'ad_av', ad_info: {}, card_type: 'small_cover_v99' },
        { card_goto: 'av', card_type: 'small_cover_v99', title: 'future-card' }
      ]
    }
  });
  const res = JSON.parse(transform('https://app.bilibili.com/x/v2/feed/index?build=99900000', input));
  assert.equal(res.data.items.length, 1);
  assert.equal(res.data.items[0].title, 'future-card');
});

test('purifies vertical story feed and strips clutter fields', () => {
  const input = JSON.stringify({
    data: {
      items: [
        { card_goto: 'vertical_ad_av', title: 'ad' },
        { card_goto: 'vertical_av', title: 'video', story_cart_icon: {}, game_info: {}, free_flow_toast: 'x' }
      ]
    }
  });
  const res = JSON.parse(transform('https://app.bilibili.com/x/v2/feed/index/story?a=1', input));
  assert.equal(res.data.items.length, 1);
  assert.equal(res.data.items[0].title, 'video');
  assert.equal('story_cart_icon' in res.data.items[0], false);
  assert.equal('game_info' in res.data.items[0], false);
});

test('clears splash show, neutralizes trackers, and cleans live room info', () => {
  const splash = JSON.parse(transform(
    'https://app.bilibili.com/x/v2/splash/show?build=1',
    JSON.stringify({ data: { show: [{ id: 1 }], other: 123 } })
  ));
  assert.deepEqual(splash.data.show, []);
  assert.equal(splash.data.other, 123);

  const tracker = JSON.parse(transform(
    'https://api.bilibili.com/x/pd-proxy/tracker?a=1',
    JSON.stringify({ data: { list: ['1.2.3.4:3478', '5.6.7.8:3478'] } })
  ));
  assert.deepEqual(tracker.data.list, ['stun.chat.bilibili.com:3478', 'stun.chat.bilibili.com:3478']);

  const live = JSON.parse(transform(
    'https://api.live.bilibili.com/xlive/app-room/v1/index/getInfoByRoom?room_id=1',
    JSON.stringify({
      data: {
        activity_banner_info: { a: 1 },
        play_together_info: { b: 2 },
        function_card: [{ x: 1 }],
        new_tab_info: { outer_list: [{ biz_id: 33 }, { biz_id: 1 }] },
        card_list: [{ card_type: 'banner_v2' }, { card_type: 'room_card' }],
        shopping_info: { is_show: 1 }
      }
    })
  ));
  assert.equal('activity_banner_info' in live.data, false);
  assert.deepEqual(live.data.function_card, [null]);
  assert.deepEqual(live.data.new_tab_info.outer_list, [{ biz_id: 1 }]);
  assert.deepEqual(live.data.card_list, [{ card_type: 'room_card' }]);
  assert.equal(live.data.shopping_info.is_show, 0);
});

test('leaves real VIP myinfo and invalid JSON untouched (fail-open)', () => {
  const realVip = JSON.stringify({ data: { vip: { status: 1, type: 2, due_date: 1800000000000 } } });
  assert.equal(transform('https://app.bilibili.com/x/v2/account/myinfo?a=1', realVip), null);
  assert.equal(transform('https://app.bilibili.com/x/v2/feed/index?a=1', '{bad json'), null);
});
