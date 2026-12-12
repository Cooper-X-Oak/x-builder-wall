-- 将群内已完成接龙/分享主页的其余 23 位成员全部纳入 2026-W50 本周 Ship（仅保留真实主页链接，不编造假推文）
INSERT OR IGNORE INTO ships (id, handle, week, tweet_url, tweet_id, product_url, summary, ask_type, ask, reply_count, click_count, pinned, status, created_at)
SELECT
  'ship-' || LOWER(handle) || '-intro',
  handle,
  '2026-W50',
  x_url,
  '',
  '',
  CASE
    WHEN LOWER(handle) = 'yescooocooper' THEN '群内接龙主页 · 银河系走神指南 / AI 工作流实践'
    WHEN blue_v = 1 THEN '群内接龙公开主页（已开蓝 V），欢迎点击进入主页交流与留言。'
    ELSE '群内接龙公开主页，欢迎同赛道同行点击进入主页交流与留言。'
  END,
  '',
  '',
  0,
  0,
  CASE WHEN LOWER(handle) = 'yescooocooper' THEN 1 ELSE 0 END,
  'active',
  CASE
    WHEN LOWER(handle) = 'yescooocooper' THEN '2026-12-12T08:30:00Z'
    ELSE created_at
  END
FROM members
WHERE LOWER(handle) NOT IN ('xiaoerzhan', 'ahayes18188395');

UPDATE members
SET ship_count = 1
WHERE ship_count = 0;
