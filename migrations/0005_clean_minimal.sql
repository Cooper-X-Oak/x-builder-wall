-- 清空所有非本人填写的占位废话，只保留群内真实原话
UPDATE ships
SET summary = '', ask = '', ask_type = '', product_url = ''
WHERE summary LIKE '群内接龙%'
   OR summary LIKE '群内公开发布%'
   OR summary LIKE '带正确编辑码%'
   OR summary LIKE '正在做 AI Agent 工具流%';

UPDATE ships
SET summary = '新写这个工具，可以把 Google Flow 里面的图片视频用 API 的方式接出来，不用打开 Flow 去操作浏览器。'
WHERE id = 'ship-xiaoerzhan-2131380867469861134';
