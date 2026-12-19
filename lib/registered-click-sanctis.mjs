// Product IDs matched to the 34 individual Safe Creative registrations.
// Keep this list explicit so new works do not receive a registration seal prematurely.
const registeredIds = new Set([
  '52dd5191-1b4c-4a02-8cc1-4ca7cdae65c6',
  '1e65c34d-d7f3-47a1-8cf6-8d81a406c56e',
  '0bb03350-1f20-4028-9bcb-bd33847d7ada',
  'edfbd772-ca37-42bd-9ced-8a78d2b2f0cc',
  '0d28f287-4913-4586-bf68-19df3e9f0f2e',
  '27880010-2c1c-4606-99f7-bf1b13bfa470',
  '3e45058d-53d4-4154-b7bd-e88ad4f874a0',
  '3f9e5eb1-87b6-4ebe-bf8c-542260fbda11',
  '7342f341-6898-48ef-a9a1-75d6a1636c90',
  '7cab4cd9-c404-415d-9edb-674b43b3c422',
  '0df5cb75-606d-46fa-885e-9e16ea8364ac',
  '36ab7c20-2950-4e83-836d-18aced0c4983',
  '3b2206a3-3741-44a4-bea0-3cc2544636f9',
  '52fffe0d-a69e-44b7-a927-f49cd261ea20',
  '63111c38-f3cd-4ec9-b8bb-f01e3dfe38ca',
  '6fdd50d1-0f6d-4d50-ace2-df9e5ef094ea',
  '9b92b14a-9270-4a34-b3bc-2333bed3f112',
  'a1dbe809-864e-4d5f-a06e-1baf3bcf1d86',
  '0a9e31e8-400c-4f6e-9be6-7c28de7ff226',
  '141a16ee-4403-468d-b4b4-da525660a83e',
  '28e895de-ee00-4ba5-a6a7-26024c1077fe',
  '44fe13a6-8a1f-4a0d-a7e9-bcd0452ac620',
  '4b14dc16-9ed0-4e4f-9adf-3b18eb243b97',
  '6d810814-b2c8-4df9-8a8d-c175d4cb6a13',
  '6f06bcea-272f-4cd8-84d9-15099d78a9d6',
  'b5f92170-67ec-49f0-a1b0-22366c9e5fba',
  'cc664087-0421-4cdc-a243-f1db12f4e734',
  'cff61e19-50a7-4bb0-ae76-ba56060b4e06',
  'd62ad747-1590-4425-a249-db1977c8920c',
  'd7ac26ec-9e3d-4191-b8d2-e551d25dd116',
  'f9885209-e27c-441f-8300-82085f39f6f9',
  '0b0bbd68-f5b1-4b6e-878e-be6c8403badf', // Nossa Senhora dos Filamentos
  '316dbea4-6c84-4623-b1de-9e5e8b35c4ea', // Madre Teresa de Calcutá
  'c770fe24-35a1-4ad6-9b11-e356633cbb01', // Santo Ivo
]);

export const hasClickSanctisRegistration = product => registeredIds.has(product?.id);
