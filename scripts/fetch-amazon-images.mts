import { AwsClient } from 'aws4fetch';
import fetch from 'node-fetch';

const accessKey = process.env.AMAZON_ACCESS_KEY_ID!;
const secretKey = process.env.AMAZON_SECRET_ACCESS_KEY!;
const tag = process.env.AMAZON_ASSOCIATE_TAG || 'nicholaskreme-20';

if (!accessKey || !secretKey) {
  console.log('Missing credentials'); process.exit(1);
}

const aws = new AwsClient({
  accessKeyId: accessKey,
  secretAccessKey: secretKey,
  region: 'us-east-1',
  service: 'ProductAdvertisingAPI'
});

const asins = ['B009POX60S', 'B0D3R9V2WD', 'B0FJ24VMD5', 'B0G2P3PSQ9'];

const payload = {
  PartnerTag: tag,
  PartnerType: 'Associates',
  ItemIds: asins,
  Resources: ['Images.Primary.Large', 'ItemInfo.Title'],
};

const url = 'https://webservices.amazon.com/paapi5/getitems';
const body = JSON.stringify(payload);
const signed = await aws.sign(url, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Encoding': 'amz-1.0',
    'X-Amz-Target': 'com.amazon.paapi5.v1.ProductAdvertisingAPIv1.GetItems',
    'Host': 'webservices.amazon.com'
  },
  body
});

const res = await fetch(url, { method: 'POST', headers: signed.headers as any, body });
const data = await res.json() as any;

if (data.ItemsResult?.Items) {
  for (const item of data.ItemsResult.Items) {
    const img = item.Images?.Primary?.Large?.URL;
    console.log(`${item.ASIN}|||${img || 'NO_IMAGE'}|||${item.ItemInfo?.Title?.DisplayValue?.slice(0,60)}`);
  }
} else if (data.Errors) {
  console.log('ERRORS:', JSON.stringify(data.Errors, null, 2));
} else {
  console.log('RAW:', JSON.stringify(data).slice(0, 800));
}
