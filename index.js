const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
app.use(cors({ origin: ['https://localhost:3000', 'http://localhost:3000' , 'https://fb-insights-front.vercel.app'] }));
app.use(express.json());

app.get('/api/pages', async (req, res) => {
  const { accessToken } = req.query;
  try {
    const { data } = await axios.get(
      `https://graph.facebook.com/me/accounts?access_token=${accessToken}`
    );
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/insights', async (req, res) => {
  const { pageId, pageToken, since, until } = req.query;

  const fetchMetric = async (metric, period, extraParams = {}) => {
    try {
      const { data } = await axios.get(
        `https://graph.facebook.com/v19.0/${pageId}/insights/${metric}/${period}`,
        {
          params: { since, until, access_token: pageToken, ...extraParams }
        }
      );
      const values = data.data?.[0]?.values || [];
      const total = values.reduce((sum, v) => {
        const val = typeof v.value === 'number' ? v.value : 0;
        return sum + val;
      }, 0);
      return { name: metric, values: [{ value: total }] };
    } catch (err) {
      console.error(`Error fetching ${metric}:`, err.response?.data?.error?.message);
      return { name: metric, values: [{ value: 0 }] };
    }
  };

  try {
    const results = await Promise.all([
      fetchMetric('page_follows',          'day'),               
      fetchMetric('page_post_engagements', 'total_over_range'),  
      fetchMetric('page_views_total',      'day'),               
      fetchMetric('page_fans',             'day'),               
    ]);

    const renamed = [
      { ...results[0], name: 'page_fans' },
      { ...results[1], name: 'page_post_engagements' },
      { ...results[2], name: 'page_impressions' },
      { ...results[3], name: 'page_engaged_users' }
    ];

    res.json({ data: renamed });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.listen(5000, () => console.log('Server running on port 5000'));