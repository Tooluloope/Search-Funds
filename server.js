const express = require('express');
const faker = require('faker');
const fs = require('fs');
const path = require('path');

const app = express();
const port = Number(process.env.PORT || 3000);
const maxNumberOfFunds = 10000;

if (maxNumberOfFunds > 10000) {
  throw new Error('Do not exceed 200,000 funds to be generated');
}

const getRandomIndexValue = (list) => {
  return list[Math.floor(Math.random() * list.length)];
};

const fundDescriptors = ['Growth', 'Blend', 'American', 'International', 'Target Date'];
const createFundDescriptor = () => getRandomIndexValue(fundDescriptors);

const exchanges = ['NYSE', 'NASDAQ', 'OTC Markets', 'CBOE', 'CME'];
const createExchange = () => getRandomIndexValue(exchanges);

const usedTickers = {};

const createTicker = () => {
  let ticker = '';

  do {
    ticker = '';
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

    for (let i = 0; i < 4; i += 1) {
      ticker += getRandomIndexValue(alphabet);
    }
  } while (usedTickers[ticker]);

  usedTickers[ticker] = true;
  return ticker;
};

const createFund = () => ({
  name: faker.fake(`{{company.companyName}} ${createFundDescriptor()} Fund`),
  ticker: createTicker(),
  exchange: createExchange(),
  id: faker.fake('{{datatype.uuid}}'),
});

const createFunds = (num = maxNumberOfFunds) => {
  const funds = [];

  for (let i = 0; i < num; i += 1) {
    funds.push(createFund());

    if (funds.length > 200000) {
      break;
    }
  }

  return funds;
};

const data = createFunds();

app.get('/api/v1/funds', (req, res) => {
  let { term = null } = req.query;

  if (!term) {
    res.json(data);
    return;
  }

  term = term.toLocaleLowerCase();

  const filteredData = data.filter((fund) => {
    return fund.name.toLowerCase().includes(term) || fund.ticker.toLowerCase().includes(term);
  });

  res.json(filteredData);
});

const distPath = path.join(__dirname, 'dist');

if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));

  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(port, () => {
  console.log(`Listening on port ${port}`);
});
