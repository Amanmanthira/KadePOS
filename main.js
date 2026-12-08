const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const sql = require('mssql');
const bcrypt = require('bcryptjs');
const { SHOP_TEMPLATES, getShopTemplate } = require('./renderer/shop-templates.js');


const DB = {
  server: 'localhost', database: 'LocalShop', user: 'sa', password: 'sapins@071',
  options: { encrypt: false, trustServerCertificate: true }
};
const C = 'Cashier', M = 'Store Manager', A = 'Super Admin';
const ALL = [C, M, A], MA = [M, A], ADMIN = [A];
let pool, session = null;
const r2 = x => Math.round(x * 100) / 100;

const SCHEMA = [
`IF OBJECT_ID('Users','U') IS NULL CREATE TABLE Users(Id INT IDENTITY PRIMARY KEY, Username NVARCHAR(50) NOT NULL UNIQUE, FullName NVARCHAR(100) NOT NULL, PasswordHash NVARCHAR(100) NOT NULL, Role NVARCHAR(20) NOT NULL CHECK (Role IN ('Cashier','Store Manager','Super Admin')), Active BIT NOT NULL DEFAULT 1, Permissions NVARCHAR(500) NULL)`,
`IF OBJECT_ID('Items','U') IS NULL CREATE TABLE Items(Id INT IDENTITY PRIMARY KEY, Name NVARCHAR(100) NOT NULL, Category NVARCHAR(50) NOT NULL, Price DECIMAL(12,2) NOT NULL, Stock DECIMAL(12,3) NOT NULL DEFAULT 0, Barcode NVARCHAR(50) NULL, ImageUrl NVARCHAR(500) NULL, Unit NVARCHAR(20) NOT NULL DEFAULT 'pcs', IsLoose BIT NOT NULL DEFAULT 0, Active BIT NOT NULL DEFAULT 1)`,
`IF OBJECT_ID('Sales','U') IS NULL CREATE TABLE Sales(Id INT IDENTITY PRIMARY KEY, InvoiceNo NVARCHAR(30) NULL, CashierId INT NOT NULL REFERENCES Users(Id), Total DECIMAL(12,2) NOT NULL, Paid DECIMAL(12,2) NOT NULL, Balance DECIMAL(12,2) NOT NULL, PaymentMethod NVARCHAR(20) NOT NULL DEFAULT 'Cash', Discount DECIMAL(12,2) NOT NULL DEFAULT 0, CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME())`,
`IF OBJECT_ID('SaleItems','U') IS NULL CREATE TABLE SaleItems(Id INT IDENTITY PRIMARY KEY, SaleId INT NOT NULL REFERENCES Sales(Id), ItemId INT NOT NULL REFERENCES Items(Id), ItemName NVARCHAR(100) NOT NULL, Qty DECIMAL(12,3) NOT NULL, UnitPrice DECIMAL(12,2) NOT NULL, DiscountPct DECIMAL(5,2) NOT NULL DEFAULT 0, LineTotal DECIMAL(12,2) NOT NULL, Unit NVARCHAR(20) NULL DEFAULT 'pcs')`,
`IF OBJECT_ID('Settings','U') IS NULL CREATE TABLE Settings([Key] NVARCHAR(50) PRIMARY KEY, [Value] NVARCHAR(200) NOT NULL)`,
`IF OBJECT_ID('Payments','U') IS NULL CREATE TABLE Payments(Id INT IDENTITY PRIMARY KEY, Period CHAR(7) NOT NULL, Amount DECIMAL(12,2) NOT NULL, Method NVARCHAR(20) NOT NULL, Note NVARCHAR(200) NULL, PaidAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(), RecordedBy NVARCHAR(50) NOT NULL)`,
`IF OBJECT_ID('GRNs','U') IS NULL CREATE TABLE GRNs(Id INT IDENTITY PRIMARY KEY, GrnNo NVARCHAR(50) NOT NULL UNIQUE, Supplier NVARCHAR(100) NOT NULL, InvoiceRef NVARCHAR(50) NULL, TotalCost DECIMAL(12,2) NOT NULL DEFAULT 0, Notes NVARCHAR(250) NULL, ReceivedBy NVARCHAR(100) NOT NULL, CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME())`,
`IF OBJECT_ID('GRNItems','U') IS NULL CREATE TABLE GRNItems(Id INT IDENTITY PRIMARY KEY, GrnId INT NOT NULL REFERENCES GRNs(Id) ON DELETE CASCADE, ItemId INT NOT NULL REFERENCES Items(Id), ItemName NVARCHAR(100) NOT NULL, Qty DECIMAL(12,3) NOT NULL, UnitCost DECIMAL(12,2) NOT NULL DEFAULT 0, LineTotal DECIMAL(12,2) NOT NULL DEFAULT 0, BatchNo NVARCHAR(50) NULL, ExpiryDate NVARCHAR(20) NULL, Unit NVARCHAR(20) NULL DEFAULT 'pcs')`,
`IF OBJECT_ID('SubscriptionCodes','U') IS NULL CREATE TABLE SubscriptionCodes(Code NVARCHAR(50) PRIMARY KEY, Months INT NOT NULL DEFAULT 1, UsedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(), Period NVARCHAR(10) NOT NULL, UsedBy NVARCHAR(100) NOT NULL, Note NVARCHAR(200) NULL)`,
`IF OBJECT_ID('Categories','U') IS NULL CREATE TABLE Categories(Id INT IDENTITY PRIMARY KEY, Name NVARCHAR(50) NOT NULL UNIQUE, Description NVARCHAR(200) NULL, Color NVARCHAR(20) NULL, Active BIT NOT NULL DEFAULT 1, CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME())`,
`IF OBJECT_ID('Shifts','U') IS NULL CREATE TABLE Shifts(Id INT IDENTITY PRIMARY KEY, CashierId INT NOT NULL REFERENCES Users(Id), OpenedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(), ClosedAt DATETIME2 NULL, StartingFloat DECIMAL(12,2) NOT NULL DEFAULT 0, CashSales DECIMAL(12,2) NOT NULL DEFAULT 0, CardSales DECIMAL(12,2) NOT NULL DEFAULT 0, CreditSales DECIMAL(12,2) NOT NULL DEFAULT 0, PettyIn DECIMAL(12,2) NOT NULL DEFAULT 0, PettyOut DECIMAL(12,2) NOT NULL DEFAULT 0, ExpectedCash DECIMAL(12,2) NULL, ActualCash DECIMAL(12,2) NULL, Difference DECIMAL(12,2) NULL, Notes NVARCHAR(250) NULL, Status NVARCHAR(20) NOT NULL DEFAULT 'Open')`,
`IF OBJECT_ID('PettyCash','U') IS NULL CREATE TABLE PettyCash(Id INT IDENTITY PRIMARY KEY, ShiftId INT NOT NULL REFERENCES Shifts(Id), Type NVARCHAR(10) NOT NULL CHECK (Type IN ('IN','OUT')), Amount DECIMAL(12,2) NOT NULL, Reason NVARCHAR(200) NOT NULL, RecordedBy NVARCHAR(100) NOT NULL, CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME())`,
`IF OBJECT_ID('Customers','U') IS NULL CREATE TABLE Customers(Id INT IDENTITY PRIMARY KEY, Name NVARCHAR(100) NOT NULL, Phone NVARCHAR(30) NULL, Address NVARCHAR(200) NULL, CreditLimit DECIMAL(12,2) NOT NULL DEFAULT 10000, CreditBalance DECIMAL(12,2) NOT NULL DEFAULT 0, Active BIT NOT NULL DEFAULT 1, CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME())`,
`IF OBJECT_ID('CustomerPayments','U') IS NULL CREATE TABLE CustomerPayments(Id INT IDENTITY PRIMARY KEY, CustomerId INT NOT NULL REFERENCES Customers(Id), Amount DECIMAL(12,2) NOT NULL, PaymentMethod NVARCHAR(20) NOT NULL DEFAULT 'Cash', Note NVARCHAR(200) NULL, RecordedBy NVARCHAR(100) NOT NULL, CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME())`,
`IF OBJECT_ID('SaleReturns','U') IS NULL CREATE TABLE SaleReturns(Id INT IDENTITY PRIMARY KEY, ReturnNo NVARCHAR(30) NOT NULL UNIQUE, SaleId INT NOT NULL REFERENCES Sales(Id), InvoiceNo NVARCHAR(30) NOT NULL, CashierId INT NOT NULL REFERENCES Users(Id), RefundTotal DECIMAL(12,2) NOT NULL, RefundMethod NVARCHAR(20) NOT NULL DEFAULT 'Cash', Reason NVARCHAR(250) NULL, CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME())`,
`IF OBJECT_ID('SaleReturnItems','U') IS NULL CREATE TABLE SaleReturnItems(Id INT IDENTITY PRIMARY KEY, ReturnId INT NOT NULL REFERENCES SaleReturns(Id), ItemId INT NOT NULL REFERENCES Items(Id), ItemName NVARCHAR(100) NOT NULL, Qty DECIMAL(12,3) NOT NULL, UnitPrice DECIMAL(12,2) NOT NULL, LineTotal DECIMAL(12,2) NOT NULL, Unit NVARCHAR(20) NULL DEFAULT 'pcs')`,
`IF OBJECT_ID('SupplierReturns','U') IS NULL CREATE TABLE SupplierReturns(Id INT IDENTITY PRIMARY KEY, ReturnNo NVARCHAR(50) NOT NULL UNIQUE, Supplier NVARCHAR(100) NOT NULL, GrnRef NVARCHAR(50) NULL, TotalAmount DECIMAL(12,2) NOT NULL DEFAULT 0, Reason NVARCHAR(250) NULL, ReturnedBy NVARCHAR(100) NOT NULL, CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME())`,
`IF OBJECT_ID('SupplierReturnItems','U') IS NULL CREATE TABLE SupplierReturnItems(Id INT IDENTITY PRIMARY KEY, ReturnId INT NOT NULL REFERENCES SupplierReturns(Id) ON DELETE CASCADE, ItemId INT NOT NULL REFERENCES Items(Id), ItemName NVARCHAR(100) NOT NULL, Qty DECIMAL(12,3) NOT NULL, UnitCost DECIMAL(12,2) NOT NULL DEFAULT 0, LineTotal DECIMAL(12,2) NOT NULL DEFAULT 0, BatchNo NVARCHAR(50) NULL, Reason NVARCHAR(200) NULL, Unit NVARCHAR(20) NULL DEFAULT 'pcs')`,
`IF OBJECT_ID('MobileReloads','U') IS NULL CREATE TABLE MobileReloads(Id INT IDENTITY PRIMARY KEY, ReloadNo NVARCHAR(30) NOT NULL UNIQUE, Provider NVARCHAR(30) NOT NULL, MobileNo NVARCHAR(20) NOT NULL, ReloadType NVARCHAR(30) NOT NULL DEFAULT 'Call Reload', PackageDetails NVARCHAR(100) NULL, Amount DECIMAL(12,2) NOT NULL, SaleId INT NULL REFERENCES Sales(Id), InvoiceNo NVARCHAR(30) NULL, CashierId INT NOT NULL REFERENCES Users(Id), CashierName NVARCHAR(100) NOT NULL, PaymentMethod NVARCHAR(20) NOT NULL DEFAULT 'Cash', ShiftId INT NULL, Status NVARCHAR(20) NOT NULL DEFAULT 'Completed', Notes NVARCHAR(200) NULL, CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME())`,
`IF OBJECT_ID('Discounts','U') IS NULL CREATE TABLE Discounts(Id INT IDENTITY PRIMARY KEY, Name NVARCHAR(120) NOT NULL, SeasonTag NVARCHAR(50) NULL, Scope NVARCHAR(20) NOT NULL CHECK (Scope IN ('Item','Category','All')), TargetIds NVARCHAR(MAX) NULL, DiscountType NVARCHAR(15) NOT NULL DEFAULT 'Percent' CHECK (DiscountType IN ('Percent','Fixed')), DiscountValue DECIMAL(12,2) NOT NULL, ValidFrom DATETIME2 NULL, ValidTo DATETIME2 NULL, Active BIT NOT NULL DEFAULT 1, Notes NVARCHAR(250) NULL, CreatedBy NVARCHAR(100) NULL, CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME())`
];

async function initDb() {
  const boot = await new sql.ConnectionPool({ ...DB, database: 'master' }).connect();
  await boot.request().query(`IF DB_ID('${DB.database}') IS NULL CREATE DATABASE [${DB.database}]`);
  await boot.close();
  pool = await new sql.ConnectionPool(DB).connect();
  for (const s of SCHEMA) await pool.request().query(s);

  // Safe incremental schema column migrations
  const migrations = [
    `IF COL_LENGTH('Sales', 'PaymentMethod') IS NULL ALTER TABLE Sales ADD PaymentMethod NVARCHAR(20) NOT NULL DEFAULT 'Cash'`,
    `IF COL_LENGTH('Sales', 'Discount') IS NULL ALTER TABLE Sales ADD Discount DECIMAL(12,2) NOT NULL DEFAULT 0`,
    `IF COL_LENGTH('Sales', 'CashAmount') IS NULL ALTER TABLE Sales ADD CashAmount DECIMAL(12,2) NULL DEFAULT 0`,
    `IF COL_LENGTH('Sales', 'CardAmount') IS NULL ALTER TABLE Sales ADD CardAmount DECIMAL(12,2) NULL DEFAULT 0`,
    `IF COL_LENGTH('Sales', 'CustomerId') IS NULL ALTER TABLE Sales ADD CustomerId INT NULL`,
    `IF COL_LENGTH('Sales', 'CustomerName') IS NULL ALTER TABLE Sales ADD CustomerName NVARCHAR(100) NULL`,
    `IF COL_LENGTH('Sales', 'ShiftId') IS NULL ALTER TABLE Sales ADD ShiftId INT NULL`,
    `IF COL_LENGTH('Sales', 'Status') IS NULL ALTER TABLE Sales ADD Status NVARCHAR(20) NOT NULL DEFAULT 'Completed'`,
    `IF COL_LENGTH('Items', 'ImageUrl') IS NULL ALTER TABLE Items ADD ImageUrl NVARCHAR(500) NULL`,
    `IF COL_LENGTH('Items', 'Unit') IS NULL ALTER TABLE Items ADD Unit NVARCHAR(20) NOT NULL DEFAULT 'pcs'`,
    `IF COL_LENGTH('Items', 'IsLoose') IS NULL ALTER TABLE Items ADD IsLoose BIT NOT NULL DEFAULT 0`,
    `IF COL_LENGTH('Items', 'IsKOT') IS NULL ALTER TABLE Items ADD IsKOT BIT NOT NULL DEFAULT 0`,
    `IF COL_LENGTH('Items', 'CostPrice') IS NULL ALTER TABLE Items ADD CostPrice DECIMAL(12,2) NOT NULL DEFAULT 0`,
    `IF COL_LENGTH('SaleItems', 'Unit') IS NULL ALTER TABLE SaleItems ADD Unit NVARCHAR(20) NULL DEFAULT 'pcs'`,
    `IF COL_LENGTH('SaleItems', 'BatchId') IS NULL ALTER TABLE SaleItems ADD BatchId INT NULL`,
    `IF COL_LENGTH('SaleItems', 'CostPrice') IS NULL ALTER TABLE SaleItems ADD CostPrice DECIMAL(12,2) NOT NULL DEFAULT 0`,
    `IF COL_LENGTH('GRNItems', 'Unit') IS NULL ALTER TABLE GRNItems ADD Unit NVARCHAR(20) NULL DEFAULT 'pcs'`,
    `IF COL_LENGTH('GRNItems', 'SellingPrice') IS NULL ALTER TABLE GRNItems ADD SellingPrice DECIMAL(12,2) NULL`,
    `IF OBJECT_ID('ItemBatches','U') IS NULL CREATE TABLE ItemBatches(Id INT IDENTITY PRIMARY KEY, ItemId INT NOT NULL REFERENCES Items(Id) ON DELETE CASCADE, BatchNo NVARCHAR(50) NULL, CostPrice DECIMAL(12,2) NOT NULL DEFAULT 0, SellingPrice DECIMAL(12,2) NOT NULL, Qty DECIMAL(12,3) NOT NULL DEFAULT 0, ExpiryDate NVARCHAR(20) NULL, GrnId INT NULL, CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME())`,
    `IF COL_LENGTH('Users', 'Permissions') IS NULL ALTER TABLE Users ADD Permissions NVARCHAR(500) NULL`,
    `IF COL_LENGTH('Users', 'Birthday') IS NULL ALTER TABLE Users ADD Birthday NVARCHAR(20) NULL`,
    `IF COL_LENGTH('Users', 'Gender') IS NULL ALTER TABLE Users ADD Gender NVARCHAR(15) NULL`,
    `IF OBJECT_ID('SubscriptionCodes','U') IS NULL CREATE TABLE SubscriptionCodes(Code NVARCHAR(50) PRIMARY KEY, Months INT NOT NULL DEFAULT 1, UsedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(), Period NVARCHAR(10) NOT NULL, UsedBy NVARCHAR(100) NOT NULL, Note NVARCHAR(200) NULL)`,
    `IF OBJECT_ID('SupplierReturns','U') IS NULL CREATE TABLE SupplierReturns(Id INT IDENTITY PRIMARY KEY, ReturnNo NVARCHAR(50) NOT NULL UNIQUE, Supplier NVARCHAR(100) NOT NULL, GrnRef NVARCHAR(50) NULL, TotalAmount DECIMAL(12,2) NOT NULL DEFAULT 0, Reason NVARCHAR(250) NULL, ReturnedBy NVARCHAR(100) NOT NULL, CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME())`,
    `IF OBJECT_ID('SupplierReturnItems','U') IS NULL CREATE TABLE SupplierReturnItems(Id INT IDENTITY PRIMARY KEY, ReturnId INT NOT NULL REFERENCES SupplierReturns(Id) ON DELETE CASCADE, ItemId INT NOT NULL REFERENCES Items(Id), ItemName NVARCHAR(100) NOT NULL, Qty DECIMAL(12,3) NOT NULL, UnitCost DECIMAL(12,2) NOT NULL DEFAULT 0, LineTotal DECIMAL(12,2) NOT NULL DEFAULT 0, BatchNo NVARCHAR(50) NULL, Reason NVARCHAR(200) NULL, Unit NVARCHAR(20) NULL DEFAULT 'pcs')`,
    `IF OBJECT_ID('MobileReloads','U') IS NULL CREATE TABLE MobileReloads(Id INT IDENTITY PRIMARY KEY, ReloadNo NVARCHAR(30) NOT NULL UNIQUE, Provider NVARCHAR(30) NOT NULL, MobileNo NVARCHAR(20) NOT NULL, ReloadType NVARCHAR(30) NOT NULL DEFAULT 'Call Reload', PackageDetails NVARCHAR(100) NULL, Amount DECIMAL(12,2) NOT NULL, SaleId INT NULL REFERENCES Sales(Id), InvoiceNo NVARCHAR(30) NULL, CashierId INT NOT NULL REFERENCES Users(Id), CashierName NVARCHAR(100) NOT NULL, PaymentMethod NVARCHAR(20) NOT NULL DEFAULT 'Cash', ShiftId INT NULL, Status NVARCHAR(20) NOT NULL DEFAULT 'Completed', Notes NVARCHAR(200) NULL, CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME())`,
    `IF OBJECT_ID('Discounts','U') IS NULL CREATE TABLE Discounts(Id INT IDENTITY PRIMARY KEY, Name NVARCHAR(120) NOT NULL, SeasonTag NVARCHAR(50) NULL, Scope NVARCHAR(20) NOT NULL CHECK (Scope IN ('Item','Category','All')), TargetIds NVARCHAR(MAX) NULL, DiscountType NVARCHAR(15) NOT NULL DEFAULT 'Percent' CHECK (DiscountType IN ('Percent','Fixed')), DiscountValue DECIMAL(12,2) NOT NULL, ValidFrom DATETIME2 NULL, ValidTo DATETIME2 NULL, Active BIT NOT NULL DEFAULT 1, Notes NVARCHAR(250) NULL, CreatedBy NVARCHAR(100) NULL, CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME())`,
    `IF OBJECT_ID('AuditLogs','U') IS NULL CREATE TABLE AuditLogs(Id INT IDENTITY PRIMARY KEY, UserId INT NULL, UserName NVARCHAR(100) NOT NULL, UserRole NVARCHAR(30) NULL, Action NVARCHAR(60) NOT NULL, Target NVARCHAR(150) NULL, Details NVARCHAR(500) NULL, ApprovedBy NVARCHAR(100) NULL, Severity NVARCHAR(20) NOT NULL DEFAULT 'INFO', CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME())`
  ];

  for (const m of migrations) {
    try {
      await pool.request().query(m);
    } catch (e) {
      console.warn('Migration step note:', e.message);
    }
  }

  // Seed initial ItemBatches for existing retail items that have Stock > 0 and no batches yet
  try {
    await pool.request().query(`
      INSERT INTO ItemBatches(ItemId, BatchNo, CostPrice, SellingPrice, Qty)
      SELECT i.Id, 'OPENING', ISNULL(i.CostPrice, 0), i.Price, i.Stock
      FROM Items i
      WHERE i.Active = 1 AND ISNULL(i.IsKOT, 0) = 0 AND i.Stock > 0
        AND NOT EXISTS (SELECT 1 FROM ItemBatches b WHERE b.ItemId = i.Id)
    `);
  } catch (e) {
    console.warn('ItemBatches seed note:', e.message);
  }

  // Safely alter decimal columns (Stock, Qty) by dropping dependent default constraints first
  const safeAlterDecimal = async (tableName, colName, hasDefault = true) => {
    try {
      await pool.request().query(`
        DECLARE @curType NVARCHAR(50), @curScale INT;
        SELECT @curType = DATA_TYPE, @curScale = NUMERIC_SCALE 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_NAME = '${tableName}' AND COLUMN_NAME = '${colName}';

        IF @curType IS NOT NULL AND (@curType != 'decimal' OR @curScale != 3)
        BEGIN
          DECLARE @dfName NVARCHAR(256);
          SELECT @dfName = dc.name 
          FROM sys.default_constraints dc
          JOIN sys.columns c ON c.default_object_id = dc.object_id
          WHERE dc.parent_object_id = OBJECT_ID('${tableName}') AND c.name = '${colName}';

          IF @dfName IS NOT NULL
            EXEC('ALTER TABLE [${tableName}] DROP CONSTRAINT [' + @dfName + ']');

          ALTER TABLE [${tableName}] ALTER COLUMN [${colName}] DECIMAL(12, 3) NOT NULL;

          ${hasDefault ? `
            IF NOT EXISTS (
              SELECT 1 FROM sys.default_constraints dc
              JOIN sys.columns c ON c.default_object_id = dc.object_id
              WHERE dc.parent_object_id = OBJECT_ID('${tableName}') AND c.name = '${colName}'
            )
              EXEC('ALTER TABLE [${tableName}] ADD CONSTRAINT [DF_${tableName}_${colName}] DEFAULT 0 FOR [${colName}]');
          ` : ''}
        END
      `);
    } catch (err) {
      console.warn(`Safe alter note for ${tableName}.${colName}:`, err.message);
    }
  };

  await safeAlterDecimal('Items', 'Stock', true);
  await safeAlterDecimal('SaleItems', 'Qty', false);
  await safeAlterDecimal('GRNItems', 'Qty', false);

  try {
    await pool.request().query(`
      UPDATE Settings SET [Value] = 'Commercial Bank' WHERE [Key] = 'bankName';
      UPDATE Settings SET [Value] = 'H.A Aman Manthira Hapuarachchi' WHERE [Key] = 'accName';
      UPDATE Settings SET [Value] = '8030194935' WHERE [Key] = 'accNumber';
      UPDATE Settings SET [Value] = 'Gampaha' WHERE [Key] = 'bankBranch';
    `);
  } catch {}
  const q = () => pool.request();
  if (!(await q().query('SELECT COUNT(*) c FROM Users')).recordset[0].c)
    await q().input('h', sql.NVarChar, bcrypt.hashSync('admin123', 10))
      .query(`INSERT INTO Users(Username,FullName,PasswordHash,Role,Permissions) VALUES('admin','Super Admin',@h,'Super Admin','*')`);
  if (!(await q().query('SELECT COUNT(*) c FROM Items')).recordset[0].c)
    await q().query(`INSERT INTO Items(Name,Category,Price,Stock,ImageUrl) VALUES
      ('Chicken Fried Rice','Fried Rice',650,50,'assets/food/chicken-fried-rice.jpg'),
      ('Egg Fried Rice','Fried Rice',500,50,'assets/food/egg-fried-rice.jpg'),
      ('Chicken Kottu','Kottu',700,50,'assets/food/chicken-kottu.jpg'),
      ('Cheese Kottu','Kottu',850,40,'assets/food/cheese-kottu.jpg'),
      ('Fish Cutlet','Short Eats',90,100,'assets/food/fish-cutlet.jpg'),
      ('Egg Roll','Short Eats',120,100,'assets/food/chinese-egg-roll.jpg'),
      ('Vegetable Roti','Short Eats',80,100,'assets/food/vegetable-roti.jpg'),
      ('Milk Tea','Beverages',80,100,'assets/food/ceylon-milk-tea.jpg'),
      ('Lime Juice','Beverages',150,60,'assets/food/fresh-lime-juice.jpg'),
      ('Coca-Cola 400ml','Beverages',180,60,'assets/food/coca-cola.jpg')`);
  // Seed Categories from existing items and template if empty
  await q().query(`
    INSERT INTO Categories(Name, Active)
    SELECT DISTINCT RTRIM(LTRIM(Category)), 1 FROM Items 
    WHERE Category IS NOT NULL AND RTRIM(LTRIM(Category)) != ''
    AND RTRIM(LTRIM(Category)) NOT IN (SELECT Name FROM Categories)
  `);
  if (!(await q().query('SELECT COUNT(*) c FROM Categories WHERE Active=1')).recordset[0].c) {
    const initCats = (SHOP_TEMPLATES.restaurant.categories || []);
    for (const c of initCats) {
      await q().input('c', sql.NVarChar, c).query('IF NOT EXISTS(SELECT 1 FROM Categories WHERE Name=@c) INSERT INTO Categories(Name,Active) VALUES(@c,1)');
    }
  }
  const defaults = {
    subEnabled: '1',
    fee: '3000',
    dueDay: '25',
    installedOn: new Date().toISOString(),
    bankName: 'Commercial Bank',
    accName: 'H.A Aman Manthira Hapuarachchi',
    accNumber: '8030194935',
    bankBranch: 'Gampaha',
    bankNotes: 'Please state your store name and bill invoice ID as payment reference.',
    shopType: 'restaurant',
    shopName: 'Kade POS Supermarket & Cafe',
    shopTagline: 'Fresh Quality Groceries & Food',
    shopAddress: 'No 124, High Level Road, Colombo 03',
    shopPhone: '071 234 5678 / 011 234 5678',
    shopTaxNo: 'BR-2024-99881',
    receiptHeader: 'WELCOME TO KADE POS',
    receiptFooter: 'Thank you for shopping with us! Please come again.',
    receiptPaperWidth: '80mm',
    receiptAutoPrint: '1',
    backupPath: path.join(require('os').homedir(), 'KadePOS_Backups')
  };
  for (const [k, v] of Object.entries(defaults))
    await q().input('k', sql.NVarChar, k).input('v', sql.NVarChar, v)
      .query('IF NOT EXISTS(SELECT 1 FROM Settings WHERE [Key]=@k) INSERT INTO Settings([Key],[Value]) VALUES(@k,@v)');
}

/* ---------- Subscription logic ---------- */
async function getSettings() {
  const o = {};
  (await pool.request().query('SELECT [Key] k, [Value] v FROM Settings')).recordset.forEach(x => (o[x.k] = x.v));
  return o;
}
const setSetting = (k, v) => pool.request().input('k', sql.NVarChar, k).input('v', sql.NVarChar, String(v))
  .query('IF EXISTS(SELECT 1 FROM Settings WHERE [Key]=@k) UPDATE Settings SET [Value]=@v WHERE [Key]=@k ELSE INSERT INTO Settings([Key],[Value]) VALUES(@k,@v)');
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

async function subStatus() {
  const s = await getSettings();
  const subEnabled = s.subEnabled !== '0';
  const dueDay = +s.dueDay || 25, fee = +s.fee || 3000;
  // Basic clock-rollback protection: never go behind the last date we saw.
  let now = new Date();
  const seen = s.lastSeen ? new Date(s.lastSeen) : null;
  if (seen && seen > now) now = seen; else await setSetting('lastSeen', now.toISOString());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const inst = new Date(s.installedOn || now);
  const installKey = `${inst.getFullYear()}-${String(inst.getMonth() + 1).padStart(2, '0')}`;
  const installDateStr = `${inst.getFullYear()}-${String(inst.getMonth() + 1).padStart(2, '0')}-${String(inst.getDate()).padStart(2, '0')}`;
  const paid = new Set((await pool.request().query('SELECT DISTINCT Period FROM Payments')).recordset.map(r => r.Period));
  const tamperLocked = s.subTamperLocked === '1';
  const failedAttempts = +s.subFailedAttempts || 0;

  const res = {
    subEnabled,
    licenseMode: subEnabled ? 'subscription' : 'lifetime',
    state: tamperLocked ? 'tamper_locked' : 'ok',
    tamperLocked,
    failedAttempts,
    fee, 
    dueDay, 
    due: null, 
    period: null, 
    daysLeft: null, 
    nextDue: null, 
    freeMonth: installKey,
    installedOn: installDateStr,
    bankDetails: {
      bankName: s.bankName || 'Commercial Bank',
      accName: s.accName || 'H.A Aman Manthira Hapuarachchi',
      accNumber: s.accNumber || '8030194935',
      bankBranch: s.bankBranch || 'Gampaha',
      bankNotes: s.bankNotes || 'Please state your store name and bill invoice ID as payment reference.'
    }
  };

  // If tamper locked, return immediately so the security lockout stays active!
  if (tamperLocked) {
    return res;
  }

  // If subscription is turned OFF (One-Time Payment / Lifetime License project):
  // Never lock or show warnings. Return immediately with full access state!
  if (!subEnabled) {
    return res;
  }

  for (let m = -2; m <= 3; m++) {
    const dim = new Date(today.getFullYear(), today.getMonth() + m + 1, 0).getDate();
    const d = new Date(today.getFullYear(), today.getMonth() + m, Math.min(dueDay, dim));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const diff = Math.round((d - today) / 864e5);
    // Find next upcoming due date (only for months after installation month)
    if (!res.nextDue && diff >= 0 && key > installKey) res.nextDue = ymd(d);
    // Installation month and any prior months are 100% free - customer can use system with no codes needed!
    if (paid.has(key) || key <= installKey) continue;
    if (diff <= -3) return { ...res, state: 'locked', due: ymd(d), period: key, daysLeft: diff };
    if (diff <= 7 && res.state === 'ok') Object.assign(res, { state: 'warning', due: ymd(d), period: key, daysLeft: diff });
  }
  return res;
}
const recordPayment = (period, amount, method, note, by) => pool.request()
  .input('p', sql.Char(7), period).input('a', sql.Decimal(12, 2), amount).input('m', sql.NVarChar, method)
  .input('n', sql.NVarChar, note || null).input('b', sql.NVarChar, by)
  .query('INSERT INTO Payments(Period,Amount,Method,Note,RecordedBy) VALUES(@p,@a,@m,@n,@b)');

/* ---------- IPC plumbing: auth + RBAC + subscription lock enforced here ---------- */
function hasAccess(ch, session, roles) {
  if (!session) return false;
  // Super Admin always has full access to everything
  if (session.role === A) return true;

  // users:* and sub:* are strictly restricted to Super Admin by default
  if (ch.startsWith('users:') || ch.startsWith('sub:')) {
    return false;
  }

  // Determine user permissions list
  let userPerms = [];
  if (session.permissions) {
    userPerms = session.permissions.split(',').map(s => s.trim().toLowerCase());
  } else {
    // Default fallback by role
    if (session.role === M) userPerms = ['pos', 'dashboard', 'items', 'grn', 'reports', 'receipts'];
    else if (session.role === C) userPerms = ['pos', 'dashboard'];
  }

  // Channel to permission mapping
  if (ch.startsWith('sales:')) return userPerms.includes('pos');
  if (ch.startsWith('dashboard:')) return userPerms.includes('dashboard');
  if (ch.startsWith('items:')) {
    if (ch === 'items:list') return userPerms.includes('pos') || userPerms.includes('items') || userPerms.includes('grn');
    return userPerms.includes('items');
  }
  if (ch.startsWith('categories:')) {
    if (ch === 'categories:list') return true;
    return userPerms.includes('items') || session.role === A || session.role === M;
  }
  if (ch.startsWith('discounts:')) {
    if (ch === 'discounts:active') return true;
    return userPerms.includes('discounts') || session.role === A || session.role === M;
  }
  if (ch.startsWith('grn:') || ch.startsWith('supplierReturns:')) return userPerms.includes('grn');
  if (ch.startsWith('reports:')) return userPerms.includes('reports');
  if (ch.startsWith('settings:')) {
    if (ch === 'settings:getReceipt' || ch === 'settings:getShopProfile') return true;
    return userPerms.includes('receipts');
  }
  if (ch === 'printers:list' || ch === 'kot:print') return true;
  if (ch.startsWith('audit:')) {
    if (ch === 'audit:getSecurityConfig' || ch === 'audit:verifyPin' || ch === 'audit:log') return true;
    return userPerms.includes('reports') || session.role === A || session.role === M;
  }
  if (ch.startsWith('backup:')) {
    if (ch === 'backup:runNow' || ch === 'backup:getStatus' || ch === 'backup:openFolder' || ch === 'backup:openCloudFolder' || ch === 'backup:detectCloudPaths') return true;
    return userPerms.includes('backup') || session.role === A;
  }

  return roles ? roles.includes(session.role) : true;
}

function handle(ch, roles, fn) {
  ipcMain.handle(ch, async (_e, p = {}) => {
    try {
      if (roles) {
        if (!session) throw new Error('Not logged in');
        if (!hasAccess(ch, session, roles)) throw new Error('Permission denied');
        const currSub = await subStatus();
        if (!ch.startsWith('sub:') && (currSub.state === 'locked' || currSub.state === 'tamper_locked')) throw new Error('SYSTEM_LOCKED');
      }
      return { ok: true, data: await fn(p) };
    } catch (e) { return { ok: false, error: e.message }; }
  });
}
const rng = (p, rq) => rq.input('f', sql.VarChar, (p && p.from) || '2000-01-01').input('t', sql.VarChar, (p && p.to) || '2099-12-31');
const RANGE = 'CreatedAt >= CAST(@f AS DATE) AND CreatedAt < DATEADD(day,1,CAST(@t AS DATE))';

handle('auth:login', null, async ({ username, password }) => {
  const u = (await pool.request().input('u', sql.NVarChar, username || '')
    .query('SELECT * FROM Users WHERE Username=@u AND Active=1')).recordset[0];
  if (!u || !bcrypt.compareSync(password || '', u.PasswordHash)) throw new Error('Invalid username or password');
  session = {
    id: u.Id,
    username: u.Username,
    fullName: u.FullName,
    role: u.Role,
    permissions: u.Permissions || null,
    birthday: u.Birthday || null,
    gender: u.Gender || null
  };
  return session;
});
handle('auth:changePassword', null, async ({ currentPassword, newPassword }) => {
  if (!session) throw new Error('Not logged in');
  if (!newPassword || newPassword.trim().length < 6) throw new Error('New password must be at least 6 characters');
  const u = (await pool.request().input('id', sql.Int, session.id).query('SELECT * FROM Users WHERE Id=@id AND Active=1')).recordset[0];
  if (!u) throw new Error('User not found');
  if (!bcrypt.compareSync(currentPassword || '', u.PasswordHash)) throw new Error('Current password is incorrect');
  await pool.request()
    .input('id', sql.Int, session.id)
    .input('h', sql.NVarChar, bcrypt.hashSync(newPassword.trim(), 10))
    .query('UPDATE Users SET PasswordHash=@h WHERE Id=@id');
  return true;
});
handle('auth:logout', null, async () => { session = null; });
handle('sub:status', null, subStatus);
handle('sub:override', null, async ({ username, password }) => {
  const u = (await pool.request().input('u', sql.NVarChar, username || '')
    .query(`SELECT * FROM Users WHERE Username=@u AND Active=1 AND Role='Super Admin'`)).recordset[0];
  if (!u || !bcrypt.compareSync(password || '', u.PasswordHash)) throw new Error('Super Admin credentials required');
  const st = await subStatus();
  if (st.state === 'locked' || st.state === 'tamper_locked') {
    const p = st.period || `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    await recordPayment(p, 0, 'OVERRIDE', 'Manual unlock', u.Username);
  }
  await setSetting('subTamperLocked', '0');
  await setSetting('subFailedAttempts', '0');
  return true;
});
handle('sub:unlockTamper', null, async ({ fullName, password }) => {
  const normName = String(fullName || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const expectedName = 'aman manthira hapuarachchi';

  if (normName !== expectedName) {
    throw new Error('Invalid Super Admin Full Name. Security unlock failed.');
  }

  const u = (await pool.request()
    .query(`SELECT TOP 1 * FROM Users WHERE Role='Super Admin' AND Active=1`)).recordset[0];

  if (!u || !bcrypt.compareSync(password || '', u.PasswordHash)) {
    throw new Error('Invalid Super Admin Password. Verification failed.');
  }

  await setSetting('subTamperLocked', '0');
  await setSetting('subFailedAttempts', '0');

  const st = await subStatus();
  if (st.state === 'locked' || st.state === 'tamper_locked') {
    const p = st.period || `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    await recordPayment(p, 0, 'OVERRIDE', `Tamper unlock by ${u.FullName || fullName}`, u.Username);
  }

  return { success: true, message: 'Terminal security lockout cleared successfully.' };
});
handle('sub:overview', ADMIN, async () => ({
  status: await subStatus(),
  payments: (await pool.request().query('SELECT TOP 36 * FROM Payments ORDER BY Id DESC')).recordset
}));
handle('sub:setMode', ADMIN, async ({ subEnabled }) => {
  const val = subEnabled ? '1' : '0';
  await setSetting('subEnabled', val);
  return await subStatus();
});
handle('sub:save', ADMIN, async ({ fee, dueDay, installedOn, subEnabled }) => {
  if (subEnabled !== undefined) {
    await setSetting('subEnabled', subEnabled ? '1' : '0');
  }
  if (fee !== undefined && dueDay !== undefined) {
    if (!(fee >= 0) || !(dueDay >= 1 && dueDay <= 28)) throw new Error('Fee must be >= 0 and due day 1-28');
    await setSetting('fee', fee);
    await setSetting('dueDay', Math.floor(dueDay));
  }
  if (installedOn) {
    const d = new Date(installedOn);
    if (!isNaN(d.getTime())) {
      await setSetting('installedOn', d.toISOString());
    }
  }
  return await subStatus();
});
handle('sub:saveBank', ADMIN, async ({ bankName, accName, accNumber, bankBranch, bankNotes }) => {
  await setSetting('bankName', (bankName || '').trim());
  await setSetting('accName', (accName || '').trim());
  await setSetting('accNumber', (accNumber || '').trim());
  await setSetting('bankBranch', (bankBranch || '').trim());
  await setSetting('bankNotes', (bankNotes || '').trim());
  return true;
});
handle('sub:pay', ADMIN, async ({ period, amount, method, note }) => {
  if (!/^\d{4}-\d{2}$/.test(period)) throw new Error('Period must be YYYY-MM');
  await recordPayment(period, +amount || 0, method || 'Cash', note, session.username);
});

/* ---------- Secret 10-Character Activation Code System ---------- */
// Secret Pattern Rule: Exactly 10 characters (alphanumeric), containing exactly three '1's and exactly one 'A'
function verifySecretCodePattern(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase().replace(/[\s\-_]/g, '');
  if (code.length !== 10) {
    return { valid: false, error: 'Activation code must be exactly 10 alphanumeric characters.' };
  }
  if (!/^[A-Z0-9]{10}$/.test(code)) {
    return { valid: false, error: 'Code must only contain letters and numbers (10 characters).' };
  }
  const onesCount = (code.match(/1/g) || []).length;
  const aCount = (code.match(/A/g) || []).length;
  if (onesCount !== 3 || aCount !== 1) {
    return { valid: false, error: 'Invalid activation code.' };
  }
  return { valid: true, code };
}

function generateSecretCode() {
  const chars = 'BCDEFGHIJKLMNOPQRSTUVWXYZ23456789'; // valid characters excluding 1 and A
  const parts = ['1', '1', '1', 'A'];
  for (let i = 0; i < 6; i++) {
    parts.push(chars[Math.floor(Math.random() * chars.length)]);
  }
  for (let i = parts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [parts[i], parts[j]] = [parts[j], parts[i]];
  }
  return parts.join('');
}

handle('sub:redeemCode', null, async ({ code }) => {
  const s = await getSettings();
  if (s.subTamperLocked === '1') {
    throw new Error('TERMINAL SECURITY LOCKOUT: Terminal is locked due to unauthorized attempts. Contact vendor Aman Manthira Hapuarachchi to unlock.');
  }

  const cleanCode = (code || '').trim().toUpperCase().replace(/[\s\-_]/g, '');
  if (!cleanCode) {
    throw new Error('Please enter the 10-character activation code.');
  }

  // Must enter all 10 keys (cannot submit incomplete or only '111')
  if (cleanCode.length !== 10) {
    throw new Error('Activation code must be exactly 10 characters. Please enter all 10 keys before submitting.');
  }

  const check = verifySecretCodePattern(cleanCode);
  if (!check.valid) {
    const currentFailed = (+s.subFailedAttempts || 0) + 1;
    await setSetting('subFailedAttempts', currentFailed);

    if (currentFailed >= 2) {
      await setSetting('subTamperLocked', '1');
      throw new Error('🚨 TERMINAL SECURITY LOCKOUT TRIGGERED! 2 invalid code attempts reached. Terminal is permanently locked. Vendor Aman Manthira Hapuarachchi credentials required to unlock.');
    } else {
      const remaining = 2 - currentFailed;
      throw new Error(`Invalid activation code! WARNING: ${remaining} attempt remaining before terminal security lockout!`);
    }
  }

  // Check if code was already used in SQL database
  let isUsedInDb = false;
  try {
    const checkDb = await pool.request()
      .input('c', sql.NVarChar, cleanCode)
      .query('SELECT 1 FROM SubscriptionCodes WHERE Code=@c');
    if (checkDb.recordset.length > 0) isUsedInDb = true;
  } catch {}

  if (isUsedInDb) {
    throw new Error('This activation code has already been redeemed! Each code can only be used once.');
  }

  const st = await subStatus();
  let targetPeriod = st.period;

  if (!targetPeriod) {
    const paid = new Set((await pool.request().query('SELECT DISTINCT Period FROM Payments')).recordset.map(r => r.Period));
    const now = new Date();
    for (let m = 0; m <= 24; m++) {
      const d = new Date(now.getFullYear(), now.getMonth() + m, 1);
      const pKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!paid.has(pKey)) {
        targetPeriod = pKey;
        break;
      }
    }
  }

  if (!targetPeriod) {
    const now = new Date();
    targetPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }

  const user = session ? session.username : 'Customer';

  try {
    await pool.request()
      .input('c', sql.NVarChar, cleanCode)
      .input('m', sql.Int, 1)
      .input('p', sql.NVarChar, targetPeriod)
      .input('u', sql.NVarChar, user)
      .input('n', sql.NVarChar, 'Activated via vendor secret pattern license code')
      .query('IF NOT EXISTS(SELECT 1 FROM SubscriptionCodes WHERE Code=@c) INSERT INTO SubscriptionCodes(Code,Months,Period,UsedBy,Note,UsedAt) VALUES(@c,@m,@p,@u,@n,SYSDATETIME())');
  } catch (err) {
    console.error('DB insert into SubscriptionCodes error:', err.message);
  }

  await recordPayment(targetPeriod, st.fee || 3000, 'ACTIVATION_CODE', `Activated via code ${cleanCode}`, user);

  // Reset failed attempts and tamper lock on successful activation!
  await setSetting('subFailedAttempts', '0');
  await setSetting('subTamperLocked', '0');

  const updatedStatus = await subStatus();
  return {
    success: true,
    code: cleanCode,
    period: targetPeriod,
    months: 1,
    status: updatedStatus
  };
});

handle('sub:generateCode', ADMIN, async () => {
  let code = '';
  for (let attempts = 0; attempts < 100; attempts++) {
    code = generateSecretCode();
    const check = await pool.request().input('c', sql.NVarChar, code).query('SELECT 1 FROM SubscriptionCodes WHERE Code=@c');
    if (check.recordset.length === 0) break;
  }
  return { code };
});

handle('sub:listCodes', ADMIN, async () => {
  try {
    const dbCodes = (await pool.request().query('SELECT Code, UsedAt, Period, UsedBy, Note FROM SubscriptionCodes ORDER BY UsedAt DESC')).recordset;
    return {
      total: dbCodes.length,
      used: dbCodes.length,
      available: 'Unlimited (Dynamic Secret Pattern)',
      codes: dbCodes.map(d => ({
        code: d.Code,
        used: true,
        usedAt: d.UsedAt,
        usedPeriod: d.Period,
        usedBy: d.UsedBy,
        months: 1
      }))
    };
  } catch (e) {
    return { total: 0, used: 0, available: 'Unlimited (Dynamic Secret Pattern)', codes: [] };
  }
});

/* ---------- Receipt & Store Profile Settings ---------- */
handle('settings:getReceipt', ALL, async () => {
  const s = await getSettings();
  const shopType = s.shopType || 'restaurant';
  const profile = SHOP_TEMPLATES[shopType] || SHOP_TEMPLATES.restaurant;
  return {
    shopType,
    shopName: s.shopName || profile.defaultShopName,
    shopTagline: s.shopTagline || profile.defaultTagline,
    shopAddress: s.shopAddress || 'No 124, High Level Road, Colombo 03',
    shopPhone: s.shopPhone || '071 234 5678 / 011 234 5678',
    shopTaxNo: s.shopTaxNo || 'BR-2024-99881',
    receiptHeader: s.receiptHeader || profile.defaultReceiptHeader,
    receiptFooter: s.receiptFooter || profile.defaultReceiptFooter,
    receiptPaperWidth: s.receiptPaperWidth || '80mm',
    receiptAutoPrint: s.receiptAutoPrint !== '0' ? '1' : '0',
    cashierPrinter: s.cashierPrinter || '',
    kotEnabled: s.kotEnabled !== '0' ? '1' : '0',
    kotPrinter: s.kotPrinter || '',
    kotPaperWidth: s.kotPaperWidth || '80mm'
  };
});

handle('settings:saveReceipt', MA, async (settings = {}) => {
  if (settings.shopType !== undefined && SHOP_TEMPLATES[settings.shopType]) {
    await setSetting('shopType', settings.shopType);
  }
  if (settings.shopName !== undefined) await setSetting('shopName', (settings.shopName || '').trim());
  if (settings.shopTagline !== undefined) await setSetting('shopTagline', (settings.shopTagline || '').trim());
  if (settings.shopAddress !== undefined) await setSetting('shopAddress', (settings.shopAddress || '').trim());
  if (settings.shopPhone !== undefined) await setSetting('shopPhone', (settings.shopPhone || '').trim());
  if (settings.shopTaxNo !== undefined) await setSetting('shopTaxNo', (settings.shopTaxNo || '').trim());
  if (settings.receiptHeader !== undefined) await setSetting('receiptHeader', (settings.receiptHeader || '').trim());
  if (settings.receiptFooter !== undefined) await setSetting('receiptFooter', (settings.receiptFooter || '').trim());
  if (settings.receiptPaperWidth !== undefined) await setSetting('receiptPaperWidth', settings.receiptPaperWidth === '58mm' ? '58mm' : '80mm');
  if (settings.receiptAutoPrint !== undefined) await setSetting('receiptAutoPrint', settings.receiptAutoPrint ? '1' : '0');
  if (settings.cashierPrinter !== undefined) await setSetting('cashierPrinter', (settings.cashierPrinter || '').trim());
  if (settings.kotEnabled !== undefined) await setSetting('kotEnabled', settings.kotEnabled ? '1' : '0');
  if (settings.kotPrinter !== undefined) await setSetting('kotPrinter', (settings.kotPrinter || '').trim());
  if (settings.kotPaperWidth !== undefined) await setSetting('kotPaperWidth', settings.kotPaperWidth === '58mm' ? '58mm' : '80mm');
  return true;
});

handle('printers:list', ALL, async () => {
  const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
  if (!win) return [];
  const list = await win.webContents.getPrintersAsync();
  return list.map(p => ({ name: p.name, displayName: p.displayName || p.name, isDefault: Boolean(p.isDefault) }));
});

handle('kot:print', ALL, async ({ html, deviceName = '' }) => {
  if (!html) throw new Error('No KOT content to print');
  const kotWin = new BrowserWindow({
    show: false,
    width: 420,
    height: 700,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  try {
    await kotWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
    return await new Promise(resolve => {
      const opts = { silent: true, printBackground: true };
      if (deviceName && deviceName.trim()) opts.deviceName = deviceName.trim();
      kotWin.webContents.print(opts, (success, failureReason) => {
        try { kotWin.close(); } catch {}
        resolve({ ok: Boolean(success), error: success ? null : (failureReason || 'Print failed') });
      });
    });
  } catch (err) {
    try { kotWin.close(); } catch {}
    return { ok: false, error: err.message };
  }
});

/* ---------- Multi-Industry Business Profiles & Catalog Templates ---------- */
handle('settings:getShopProfile', ALL, async () => {
  const s = await getSettings();
  const shopType = s.shopType || 'restaurant';
  const profile = SHOP_TEMPLATES[shopType] || SHOP_TEMPLATES.restaurant;
  return {
    shopType,
    shopName: s.shopName || profile.defaultShopName,
    shopTagline: s.shopTagline || profile.defaultTagline,
    receiptHeader: s.receiptHeader || profile.defaultReceiptHeader,
    receiptFooter: s.receiptFooter || profile.defaultReceiptFooter,
    shopAddress: s.shopAddress || 'No 124, High Level Road, Colombo 03',
    shopPhone: s.shopPhone || '071 234 5678 / 011 234 5678',
    shopTaxNo: s.shopTaxNo || 'BR-2024-99881',
    profile,
    allProfiles: SHOP_TEMPLATES
  };
});

handle('settings:setShopProfile', ADMIN, async ({ shopType, applyPresets = false, shopName, shopTagline, receiptHeader, receiptFooter }) => {
  if (!shopType || !SHOP_TEMPLATES[shopType]) throw new Error(`Invalid shop profile: ${shopType}`);
  const profile = SHOP_TEMPLATES[shopType];
  await setSetting('shopType', shopType);

  if (applyPresets) {
    await setSetting('shopName', profile.defaultShopName);
    await setSetting('shopTagline', profile.defaultTagline);
    await setSetting('receiptHeader', profile.defaultReceiptHeader);
    await setSetting('receiptFooter', profile.defaultReceiptFooter);
  } else {
    if (shopName !== undefined && shopName.trim()) await setSetting('shopName', shopName.trim());
    if (shopTagline !== undefined && shopTagline.trim()) await setSetting('shopTagline', shopTagline.trim());
    if (receiptHeader !== undefined && receiptHeader.trim()) await setSetting('receiptHeader', receiptHeader.trim());
    if (receiptFooter !== undefined && receiptFooter.trim()) await setSetting('receiptFooter', receiptFooter.trim());
  }
  return { success: true, shopType, profile };
});

handle('settings:loadTemplateItems', ADMIN, async ({ shopType, mode = 'append' } = {}) => {
  const s = await getSettings();
  const targetType = shopType || s.shopType || 'restaurant';
  const profile = SHOP_TEMPLATES[targetType] || SHOP_TEMPLATES.restaurant;
  const sampleItems = profile.sampleItems || [];
  if (!sampleItems.length) throw new Error(`No template items found for ${targetType}`);

  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    if (mode === 'replace') {
      // Soft-delete existing active items so historical sales and GRNs remain linked
      await new sql.Request(tx).query('UPDATE Items SET Active=0 WHERE Active=1');
    }

    for (const item of sampleItems) {
      await new sql.Request(tx)
        .input('name', sql.NVarChar, item.name)
        .input('cat', sql.NVarChar, item.category)
        .input('price', sql.Decimal(12, 2), item.price)
        .input('stock', sql.Decimal(12, 3), item.stock)
        .input('barcode', sql.NVarChar, item.barcode || null)
        .input('img', sql.NVarChar, item.imageUrl || null)
        .input('unit', sql.NVarChar, item.unit || 'pcs')
        .input('loose', sql.Bit, item.isLoose ? 1 : 0)
        .query(`
          IF EXISTS(SELECT 1 FROM Items WHERE Name=@name)
            UPDATE Items SET Category=@cat, Price=@price, Stock=@stock, Barcode=@barcode, ImageUrl=@img, Unit=@unit, IsLoose=@loose, Active=1 WHERE Name=@name
          ELSE
            INSERT INTO Items(Name,Category,Price,Stock,Barcode,ImageUrl,Unit,IsLoose,Active) VALUES(@name,@cat,@price,@stock,@barcode,@img,@unit,@loose,1)
        `);
    }

    // Also ensure all categories from template are registered in Categories table
    for (const catName of (profile.categories || [])) {
      await new sql.Request(tx)
        .input('c', sql.NVarChar, catName)
        .query('IF NOT EXISTS(SELECT 1 FROM Categories WHERE Name=@c) INSERT INTO Categories(Name,Active) VALUES(@c,1) ELSE UPDATE Categories SET Active=1 WHERE Name=@c');
    }

    await tx.commit();
    return { success: true, count: sampleItems.length, shopType: targetType, mode };
  } catch (err) {
    await tx.rollback();
    throw err;
  }
});

handle('users:list', ADMIN, async () => (await pool.request().query('SELECT Id,Username,FullName,Role,Active,Permissions,Birthday,Gender FROM Users ORDER BY Id')).recordset);
handle('users:save', ADMIN, async ({ id, username, fullName, password, role, active, permissions, birthday, gender }) => {
  if (![C, M, A].includes(role)) throw new Error('Invalid role');
  if (!username?.trim() || !fullName?.trim()) throw new Error('Username and name are required');
  if (id === session.id && (role !== A || !active)) throw new Error('You cannot demote or disable yourself');
  const cleanBday = birthday && String(birthday).trim() ? String(birthday).trim() : null;
  const cleanGender = gender && ['Male', 'Female'].includes(String(gender).trim()) ? String(gender).trim() : null;
  const rq = pool.request().input('u', sql.NVarChar, username.trim()).input('n', sql.NVarChar, fullName.trim())
    .input('r', sql.NVarChar, role).input('a', sql.Bit, active ? 1 : 0)
    .input('perm', sql.NVarChar, permissions !== undefined ? permissions : null)
    .input('bday', sql.NVarChar, cleanBday)
    .input('gen', sql.NVarChar, cleanGender);
  if (id) {
    rq.input('id', sql.Int, id);
    if (password && password.trim()) {
      if (password.trim().length < 6) throw new Error('Password must be at least 6 characters');
      rq.input('h', sql.NVarChar, bcrypt.hashSync(password.trim(), 10));
      await rq.query('UPDATE Users SET Username=@u,FullName=@n,Role=@r,Active=@a,PasswordHash=@h,Permissions=@perm,Birthday=@bday,Gender=@gen WHERE Id=@id');
    } else {
      await rq.query('UPDATE Users SET Username=@u,FullName=@n,Role=@r,Active=@a,Permissions=@perm,Birthday=@bday,Gender=@gen WHERE Id=@id');
    }
  } else {
    if (!password || password.trim().length < 6) throw new Error('Password must be at least 6 characters');
    rq.input('h', sql.NVarChar, bcrypt.hashSync(password.trim(), 10));
    await rq.query('INSERT INTO Users(Username,FullName,PasswordHash,Role,Active,Permissions,Birthday,Gender) VALUES(@u,@n,@h,@r,@a,@perm,@bday,@gen)');
  }
  return true;
});
handle('users:changePassword', ADMIN, async ({ id, newPassword }) => {
  if (!newPassword || newPassword.trim().length < 6) throw new Error('Password must be at least 6 characters');
  await pool.request()
    .input('id', sql.Int, id)
    .input('h', sql.NVarChar, bcrypt.hashSync(newPassword.trim(), 10))
    .query('UPDATE Users SET PasswordHash=@h WHERE Id=@id');
  return true;
});

/* ---------- Security Audit Trail & Manager PIN Protection ---------- */
async function logAudit({ action, target = null, details = null, approvedBy = null, severity = 'INFO' }) {
  try {
    if (!pool || !pool.connected) return;
    await pool.request()
      .input('uid', sql.Int, session?.id || null)
      .input('uname', sql.NVarChar, session?.fullName || session?.username || 'System')
      .input('urole', sql.NVarChar, session?.role || 'System')
      .input('act', sql.NVarChar, String(action || 'EVENT').slice(0, 60))
      .input('tgt', sql.NVarChar, target ? String(target).slice(0, 150) : null)
      .input('det', sql.NVarChar, details ? String(details).slice(0, 500) : null)
      .input('app', sql.NVarChar, approvedBy ? String(approvedBy).slice(0, 100) : null)
      .input('sev', sql.NVarChar, ['INFO', 'WARN', 'CRITICAL'].includes(severity) ? severity : 'INFO')
      .query('INSERT INTO AuditLogs(UserId, UserName, UserRole, Action, Target, Details, ApprovedBy, Severity) VALUES(@uid, @uname, @urole, @act, @tgt, @det, @app, @sev)');
  } catch (e) {
    console.warn('Audit log note:', e.message);
  }
}

async function verifyManagerPinInternal(pin) {
  const cleanPin = String(pin || '').trim();
  if (!cleanPin) throw new Error('Manager PIN is required');
  const s = await getSettings();
  if (s.managerPinHash && bcrypt.compareSync(cleanPin, s.managerPinHash)) {
    return 'Manager PIN';
  }
  // Fallback: check if PIN matches a Store Manager or Super Admin password
  const mgrs = (await pool.request().query("SELECT FullName, PasswordHash FROM Users WHERE Active=1 AND Role IN ('Store Manager', 'Super Admin')")).recordset;
  for (const m of mgrs) {
    if (m.PasswordHash && bcrypt.compareSync(cleanPin, m.PasswordHash)) {
      return m.FullName;
    }
  }
  throw new Error('Invalid Manager PIN');
}

handle('audit:getSecurityConfig', ALL, async () => {
  const s = await getSettings();
  return {
    managerPinEnabled: s.managerPinEnabled === '1',
    hasPinSet: Boolean(s.managerPinHash),
    maxCashierDiscountPct: Math.max(0, Math.min(100, +(s.maxCashierDiscountPct ?? 10) || 10)),
    requirePinForRefund: s.requirePinForRefund !== '0',
    requirePinForHighDisc: s.requirePinForHighDisc !== '0'
  };
});

handle('audit:saveSecurityConfig', MA, async ({ managerPinEnabled, newPin, maxCashierDiscountPct = 10, requirePinForRefund = true, requirePinForHighDisc = true }) => {
  await setSetting('managerPinEnabled', managerPinEnabled ? '1' : '0');
  await setSetting('maxCashierDiscountPct', Math.max(0, Math.min(100, +maxCashierDiscountPct || 0)));
  await setSetting('requirePinForRefund', requirePinForRefund ? '1' : '0');
  await setSetting('requirePinForHighDisc', requirePinForHighDisc ? '1' : '0');
  if (newPin && String(newPin).trim().length >= 4) {
    await setSetting('managerPinHash', bcrypt.hashSync(String(newPin).trim(), 10));
  }
  await logAudit({
    action: 'SECURITY_CONFIG_UPDATED',
    target: 'Manager PIN & Discount Limits',
    details: `PIN Protection: ${managerPinEnabled ? 'ON' : 'OFF'}, Max Cashier Disc: ${maxCashierDiscountPct}%`,
    severity: 'WARN'
  });
  return { ok: true };
});

handle('audit:verifyPin', ALL, async ({ pin }) => {
  const approvedBy = await verifyManagerPinInternal(pin);
  return { ok: true, approvedBy };
});

handle('audit:log', ALL, async ({ action, target, details, severity = 'INFO' }) => {
  await logAudit({ action, target, details, severity });
  return { ok: true };
});

handle('audit:list', MA, async ({ from, to, severity } = {}) => {
  const rq = rng({ from, to }, pool.request());
  let q = `
    SELECT Id, CONVERT(VARCHAR(19), CreatedAt, 120) CreatedAt, UserName, UserRole, Action,
           ISNULL(Target, '—') Target, ISNULL(Details, '—') Details, ISNULL(ApprovedBy, '—') ApprovedBy, Severity
    FROM AuditLogs
    WHERE CreatedAt >= CAST(@f AS DATE) AND CreatedAt < DATEADD(day, 1, CAST(@t AS DATE))
  `;
  if (severity && severity !== 'ALL') {
    rq.input('sev', sql.NVarChar, severity);
    q += ' AND Severity = @sev';
  }
  q += ' ORDER BY Id DESC';
  return (await rq.query(q)).recordset;
});

handle('items:list', ALL, async () => {
  const [itemsRows, batchRows] = await Promise.all([
    pool.request().query('SELECT * FROM Items WHERE Active=1 ORDER BY Category,Name'),
    pool.request().query('SELECT * FROM ItemBatches WHERE Qty > 0 ORDER BY CreatedAt ASC, Id ASC')
  ]);
  const byItem = new Map();
  for (const b of batchRows.recordset) {
    if (!byItem.has(b.ItemId)) byItem.set(b.ItemId, []);
    byItem.get(b.ItemId).push(b);
  }
  return itemsRows.recordset.map(it => ({
    ...it,
    batches: byItem.get(it.Id) || []
  }));
});

handle('items:save', MA, async ({ id, name, category, price, costPrice = 0, stock, barcode, imageUrl, unit = 'pcs', isLoose = false, isKot = false, batches = null }) => {
  price = r2(Math.max(0, +price || 0));
  costPrice = r2(Math.max(0, +costPrice || 0));
  const cleanKot = isKot ? 1 : 0;
  let finalStock = cleanKot ? 0 : Math.round((parseFloat(stock) || 0) * 1000) / 1000;
  if (!name?.trim() || !category?.trim()) throw new Error('Name and category are required');
  if (!(price >= 0) || (!cleanKot && !(finalStock >= 0))) throw new Error('Price and stock must be zero or more');
  const cleanUnit = (unit || 'pcs').trim().toLowerCase();
  const cleanLoose = (isLoose || ['kg', 'g', 'm', 'l', 'meter', 'liter'].includes(cleanUnit)) ? 1 : 0;

  const cleanBatches = (!cleanKot && Array.isArray(batches))
    ? batches
        .map(b => ({
          id: b.id ? +b.id : null,
          batchNo: (b.batchNo || '').trim() || 'BATCH',
          costPrice: r2(Math.max(0, +b.costPrice || 0)),
          sellingPrice: r2(Math.max(0, +b.sellingPrice || 0)),
          qty: Math.round((parseFloat(b.qty) || 0) * 1000) / 1000,
          expiryDate: (b.expiryDate || '').trim() || null
        }))
        .filter(b => b.qty > 0)
    : null;

  if (cleanBatches && cleanBatches.length > 0) {
    finalStock = Math.round(cleanBatches.reduce((s, b) => s + b.qty, 0) * 1000) / 1000;
    const latest = cleanBatches[cleanBatches.length - 1];
    if (latest.sellingPrice > 0) price = latest.sellingPrice;
    if (latest.costPrice > 0) costPrice = latest.costPrice;
  }

  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    const rq = new sql.Request(tx)
      .input('n', sql.NVarChar, name.trim())
      .input('c', sql.NVarChar, category.trim())
      .input('p', sql.Decimal(12, 2), price)
      .input('cp', sql.Decimal(12, 2), costPrice)
      .input('s', sql.Decimal(12, 3), finalStock)
      .input('b', sql.NVarChar, barcode?.trim() || null)
      .input('img', sql.NVarChar, imageUrl?.trim() || null)
      .input('u', sql.NVarChar, cleanUnit)
      .input('loose', sql.Bit, cleanLoose)
      .input('kot', sql.Bit, cleanKot);

    let prevItem = null;
    if (itemId) {
      prevItem = (await new sql.Request(tx).input('id', sql.Int, itemId)
        .query('SELECT Name, Price, CostPrice, Stock FROM Items WHERE Id=@id')).recordset[0];
      await rq.input('id', sql.Int, itemId)
        .query('UPDATE Items SET Name=@n,Category=@c,Price=@p,CostPrice=@cp,Stock=@s,Barcode=@b,ImageUrl=@img,Unit=@u,IsLoose=@loose,IsKOT=@kot WHERE Id=@id');
    } else {
      const ins = await rq.query('INSERT INTO Items(Name,Category,Price,CostPrice,Stock,Barcode,ImageUrl,Unit,IsLoose,IsKOT) OUTPUT inserted.Id VALUES(@n,@c,@p,@cp,@s,@b,@img,@u,@loose,@kot)');
      itemId = ins.recordset[0].Id;
    }

    if (!cleanKot) {
      if (cleanBatches !== null) {
        await new sql.Request(tx).input('iid', sql.Int, itemId).query('DELETE FROM ItemBatches WHERE ItemId=@iid');
        for (const b of cleanBatches) {
          await new sql.Request(tx)
            .input('iid', sql.Int, itemId)
            .input('bn', sql.NVarChar, b.batchNo)
            .input('cp', sql.Decimal(12, 2), b.costPrice)
            .input('sp', sql.Decimal(12, 2), b.sellingPrice > 0 ? b.sellingPrice : price)
            .input('q', sql.Decimal(12, 3), b.qty)
            .input('ed', sql.NVarChar, b.expiryDate)
            .query('INSERT INTO ItemBatches(ItemId,BatchNo,CostPrice,SellingPrice,Qty,ExpiryDate) VALUES(@iid,@bn,@cp,@sp,@q,@ed)');
        }
      } else if (!id && finalStock > 0) {
        await new sql.Request(tx)
          .input('iid', sql.Int, itemId)
          .input('cp', sql.Decimal(12, 2), costPrice)
          .input('sp', sql.Decimal(12, 2), price)
          .input('q', sql.Decimal(12, 3), finalStock)
          .query("INSERT INTO ItemBatches(ItemId,BatchNo,CostPrice,SellingPrice,Qty) VALUES(@iid,'OPENING',@cp,@sp,@q)");
      }
    }

    // Ensure category is registered in Categories
    await new sql.Request(tx).input('c', sql.NVarChar, category.trim())
      .query('IF NOT EXISTS(SELECT 1 FROM Categories WHERE Name=@c) INSERT INTO Categories(Name,Active) VALUES(@c,1) ELSE UPDATE Categories SET Active=1 WHERE Name=@c');

    await tx.commit();

    if (prevItem) {
      const changes = [];
      if (+prevItem.Price !== price) changes.push(`Price: ${prevItem.Price} -> ${price}`);
      if (+prevItem.CostPrice !== costPrice) changes.push(`Cost: ${prevItem.CostPrice} -> ${costPrice}`);
      if (+prevItem.Stock !== finalStock) changes.push(`Stock: ${prevItem.Stock} -> ${finalStock}`);
      if (changes.length) {
        await logAudit({
          action: 'ITEM_PRICE_STOCK_EDIT',
          target: name.trim(),
          details: changes.join(' | '),
          severity: 'WARN'
        });
      }
    }
  } catch (err) {
    await tx.rollback().catch(() => {});
    throw err;
  }
});
handle('items:delete', MA, async ({ id }) => { // soft delete keeps sales history intact
  const prev = (await pool.request().input('id', sql.Int, id).query('SELECT Name FROM Items WHERE Id=@id')).recordset[0];
  await pool.request().input('id', sql.Int, id).query('UPDATE Items SET Active=0 WHERE Id=@id');
  await logAudit({
    action: 'ITEM_DELETED',
    target: prev ? prev.Name : `Item #${id}`,
    details: `Soft-deleted item #${id} from active inventory`,
    severity: 'CRITICAL'
  });
});

/* ---------- Inventory Category Management Handlers ---------- */
handle('categories:list', ALL, async () => {
  const q = `
    SELECT 
      c.Id, 
      c.Name, 
      ISNULL(c.Description, '') Description, 
      ISNULL(c.Color, '') Color, 
      c.Active,
      ISNULL(COUNT(i.Id), 0) ItemCount
    FROM Categories c
    LEFT JOIN Items i ON i.Category = c.Name AND i.Active = 1
    WHERE c.Active = 1
    GROUP BY c.Id, c.Name, c.Description, c.Color, c.Active
    ORDER BY c.Name
  `;
  return (await pool.request().query(q)).recordset;
});

handle('categories:save', MA, async ({ id, name, description, color }) => {
  if (!name || !name.trim()) throw new Error('Category name is required');
  const cleanName = name.trim();
  const cleanDesc = (description || '').trim();
  const cleanColor = (color || '').trim();

  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    if (id) {
      const old = (await new sql.Request(tx)
        .input('id', sql.Int, id)
        .query('SELECT Name FROM Categories WHERE Id=@id')).recordset[0];
      if (!old) throw new Error('Category not found');

      const dup = (await new sql.Request(tx)
        .input('name', sql.NVarChar, cleanName)
        .input('id', sql.Int, id)
        .query('SELECT 1 FROM Categories WHERE Name=@name AND Id!=@id AND Active=1')).recordset[0];
      if (dup) throw new Error(`Category "${cleanName}" already exists`);

      await new sql.Request(tx)
        .input('id', sql.Int, id)
        .input('name', sql.NVarChar, cleanName)
        .input('desc', sql.NVarChar, cleanDesc)
        .input('color', sql.NVarChar, cleanColor)
        .query('UPDATE Categories SET Name=@name, Description=@desc, Color=@color WHERE Id=@id');

      if (old.Name !== cleanName) {
        await new sql.Request(tx)
          .input('oldName', sql.NVarChar, old.Name)
          .input('newName', sql.NVarChar, cleanName)
          .query('UPDATE Items SET Category=@newName WHERE Category=@oldName');
      }
    } else {
      const dup = (await new sql.Request(tx)
        .input('name', sql.NVarChar, cleanName)
        .query('SELECT Id, Active FROM Categories WHERE Name=@name')).recordset[0];
      if (dup) {
        if (dup.Active) throw new Error(`Category "${cleanName}" already exists`);
        await new sql.Request(tx)
          .input('id', sql.Int, dup.Id)
          .input('desc', sql.NVarChar, cleanDesc)
          .input('color', sql.NVarChar, cleanColor)
          .query('UPDATE Categories SET Active=1, Description=@desc, Color=@color WHERE Id=@id');
      } else {
        await new sql.Request(tx)
          .input('name', sql.NVarChar, cleanName)
          .input('desc', sql.NVarChar, cleanDesc)
          .input('color', sql.NVarChar, cleanColor)
          .query('INSERT INTO Categories(Name,Description,Color,Active) VALUES(@name,@desc,@color,1)');
      }
    }
    await tx.commit();
    return { success: true, name: cleanName };
  } catch (err) {
    await tx.rollback();
    throw err;
  }
});

handle('categories:delete', MA, async ({ id, reassignTo = 'General' }) => {
  if (!id) throw new Error('Category ID required');
  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    const cat = (await new sql.Request(tx)
      .input('id', sql.Int, id)
      .query('SELECT Name FROM Categories WHERE Id=@id')).recordset[0];
    if (!cat) throw new Error('Category not found');

    const itemCount = (await new sql.Request(tx)
      .input('name', sql.NVarChar, cat.Name)
      .query('SELECT COUNT(*) c FROM Items WHERE Category=@name AND Active=1')).recordset[0].c;

    if (itemCount > 0) {
      await new sql.Request(tx)
        .input('fallback', sql.NVarChar, reassignTo)
        .query('IF NOT EXISTS(SELECT 1 FROM Categories WHERE Name=@fallback) INSERT INTO Categories(Name,Active) VALUES(@fallback,1)');

      await new sql.Request(tx)
        .input('oldName', sql.NVarChar, cat.Name)
        .input('fallback', sql.NVarChar, reassignTo)
        .query('UPDATE Items SET Category=@fallback WHERE Category=@oldName');
    }

    await new sql.Request(tx)
      .input('id', sql.Int, id)
      .query('UPDATE Categories SET Active=0 WHERE Id=@id');

    await tx.commit();
    return { success: true, reassignedCount: itemCount, fallbackCategory: reassignTo };
  } catch (err) {
    await tx.rollback();
    throw err;
  }
});

/* ---------- Seasonal & Item/Category Discounts Engine ---------- */
function parseDiscountRow(r) {
  let targets = [];
  if (r.TargetIds) {
    try {
      const parsed = JSON.parse(r.TargetIds);
      targets = Array.isArray(parsed) ? parsed : [];
    } catch {
      targets = String(r.TargetIds).split(',').map(x => x.trim()).filter(Boolean);
    }
  }
  return { ...r, targets };
}

handle('discounts:list', MA, async () => {
  const rows = (await pool.request().query('SELECT * FROM Discounts ORDER BY Active DESC, Id DESC')).recordset;
  return rows.map(parseDiscountRow);
});

handle('discounts:active', ALL, async () => {
  const rows = (await pool.request().query(`
    SELECT * FROM Discounts
    WHERE Active = 1
      AND (ValidFrom IS NULL OR ValidFrom <= SYSDATETIME())
      AND (ValidTo IS NULL OR ValidTo >= SYSDATETIME())
    ORDER BY Id DESC
  `)).recordset;
  return rows.map(parseDiscountRow);
});

handle('discounts:save', MA, async ({ id, name, seasonTag = '', scope = 'Item', targets = [], discountType = 'Percent', discountValue, validFrom = null, validTo = null, active = true, notes = '' }) => {
  const cleanName = (name || '').trim();
  if (!cleanName) throw new Error('Discount / campaign name is required');
  if (!['Item', 'Category', 'All'].includes(scope)) throw new Error('Invalid discount scope');
  if (!['Percent', 'Fixed'].includes(discountType)) throw new Error('Invalid discount type');

  const val = r2(+discountValue || 0);
  if (!(val > 0)) throw new Error('Discount value must be greater than 0');
  if (discountType === 'Percent' && val > 100) throw new Error('Percentage discount cannot exceed 100%');

  const cleanTargets = Array.isArray(targets) ? targets.filter(x => x !== null && x !== undefined && String(x).trim() !== '') : [];
  if (scope !== 'All' && !cleanTargets.length) {
    throw new Error(`Please select at least one ${scope === 'Item' ? 'item' : 'category'} for this discount`);
  }

  const vf = validFrom ? new Date(validFrom) : null;
  const vt = validTo ? new Date(validTo) : null;
  if (vf && isNaN(vf.getTime())) throw new Error('Invalid Valid From date/time');
  if (vt && isNaN(vt.getTime())) throw new Error('Invalid Valid To date/time');
  if (vf && vt && vt < vf) throw new Error('Valid To date/time must be after Valid From date/time');

  const targetJson = scope === 'All' ? null : JSON.stringify(cleanTargets);
  const isAct = active ? 1 : 0;

  const rq = pool.request()
    .input('name', sql.NVarChar, cleanName)
    .input('season', sql.NVarChar, (seasonTag || '').trim() || null)
    .input('scope', sql.NVarChar, scope)
    .input('tids', sql.NVarChar(sql.MAX), targetJson)
    .input('dtype', sql.NVarChar, discountType)
    .input('dval', sql.Decimal(12, 2), val)
    .input('vf', sql.DateTime2, vf)
    .input('vt', sql.DateTime2, vt)
    .input('act', sql.Bit, isAct)
    .input('notes', sql.NVarChar, (notes || '').trim() || null)
    .input('by', sql.NVarChar, session.fullName || session.username);

  if (id) {
    rq.input('id', sql.Int, +id);
    const updated = (await rq.query(`
      UPDATE Discounts
      SET Name=@name, SeasonTag=@season, Scope=@scope, TargetIds=@tids,
          DiscountType=@dtype, DiscountValue=@dval, ValidFrom=@vf, ValidTo=@vt,
          Active=@act, Notes=@notes
      OUTPUT inserted.*
      WHERE Id=@id
    `)).recordset[0];
    if (!updated) throw new Error('Discount not found');
    return parseDiscountRow(updated);
  } else {
    const inserted = (await rq.query(`
      INSERT INTO Discounts(Name, SeasonTag, Scope, TargetIds, DiscountType, DiscountValue, ValidFrom, ValidTo, Active, Notes, CreatedBy)
      OUTPUT inserted.*
      VALUES(@name, @season, @scope, @tids, @dtype, @dval, @vf, @vt, @act, @notes, @by)
    `)).recordset[0];
    return parseDiscountRow(inserted);
  }
});

handle('discounts:toggle', MA, async ({ id, active }) => {
  if (!id) throw new Error('Discount ID is required');
  const isAct = active ? 1 : 0;
  const res = (await pool.request()
    .input('id', sql.Int, +id)
    .input('act', sql.Bit, isAct)
    .query('UPDATE Discounts SET Active=@act OUTPUT inserted.* WHERE Id=@id')).recordset[0];
  if (!res) throw new Error('Discount not found');
  return parseDiscountRow(res);
});

handle('discounts:delete', MA, async ({ id }) => {
  if (!id) throw new Error('Discount ID is required');
  await pool.request().input('id', sql.Int, +id).query('DELETE FROM Discounts WHERE Id=@id');
  return { success: true };
});

handle('sales:checkout', ALL, async ({ lines, paid, paymentMethod, billDiscount, cashAmount = 0, cardAmount = 0, customerId = null, shiftId = null, kotNote = '', managerPin = null }) => {
  if (!Array.isArray(lines) || !lines.length) throw new Error('Cart is empty');
  const tx = new sql.Transaction(pool); await tx.begin();
  try {
    let subtotal = 0; const out = [];
    let reloadServiceId = null;
    for (const l of lines) {
      if (l.isReload) {
        if (!reloadServiceId) {
          const rItem = (await new sql.Request(tx).query("SELECT TOP 1 Id FROM Items WHERE Name = 'Mobile Reload Service'")).recordset[0];
          reloadServiceId = rItem ? rItem.Id : null;
          if (!reloadServiceId) {
            const insItem = (await new sql.Request(tx).query(`
              INSERT INTO Items(Name, Category, Price, Stock, Unit, IsLoose, Active)
              OUTPUT inserted.Id
              VALUES('Mobile Reload Service', 'Services', 0, 999999, 'reload', 0, 1)
            `)).recordset[0];
            reloadServiceId = insItem.Id;
          }
        }
        const reloadPrice = r2(Math.max(0, +l.price || 0));
        if (reloadPrice <= 0) throw new Error('Invalid reload amount');
        const disc = Math.min(100, Math.max(0, +l.disc || 0));
        const lt = r2(reloadPrice * 1 * (1 - disc / 100));
        subtotal += lt;
        out.push({
          id: reloadServiceId,
          name: l.name || `${l.provider || 'Mobile'} Reload - ${l.mobileNo || ''}`,
          price: reloadPrice,
          qty: 1,
          disc,
          total: lt,
          unit: 'reload',
          isLoose: false,
          isReload: true,
          reloadInfo: l.reloadInfo || {
            provider: l.provider || 'Dialog',
            mobileNo: l.mobileNo || '',
            reloadType: l.reloadType || 'Call Reload',
            packageDetails: l.packageDetails || '',
            amount: reloadPrice,
            notes: l.notes || ''
          }
        });
        continue;
      }

      // prices come from the DB, never from the UI
      const qty = Math.round((parseFloat(l.qty) || 0) * 1000) / 1000;
      const disc = Math.min(100, Math.max(0, +l.disc || 0));
      if (!(qty > 0.0001)) throw new Error('Invalid quantity');

      const itemInfo = (await new sql.Request(tx).input('id', sql.Int, l.id)
        .query('SELECT Id, Name, Price, CostPrice, Unit, IsLoose, IsKOT FROM Items WHERE Id=@id AND Active=1')).recordset[0];
      if (!itemInfo) throw new Error(`Item unavailable (#${l.id})`);

      let r = itemInfo;
      let sellPrice = r.Price;
      let costPrice = r.CostPrice || 0;
      const batchId = l.batchId ? +l.batchId : null;

      if (!itemInfo.IsKOT) {
        if (batchId) {
          const bRow = (await new sql.Request(tx)
            .input('bid', sql.Int, batchId)
            .input('iid', sql.Int, l.id)
            .input('q', sql.Decimal(12, 3), qty)
            .query('UPDATE ItemBatches SET Qty=Qty-@q OUTPUT inserted.Id, inserted.SellingPrice, inserted.CostPrice WHERE Id=@bid AND ItemId=@iid AND Qty>=@q')).recordset[0];
          if (!bRow) throw new Error(`Insufficient stock in selected price batch for ${itemInfo.Name}`);
          sellPrice = bRow.SellingPrice;
          costPrice = bRow.CostPrice || 0;

          r = (await new sql.Request(tx).input('id', sql.Int, l.id).input('q', sql.Decimal(12, 3), qty)
            .query('UPDATE Items SET Stock=Stock-@q OUTPUT inserted.Id,inserted.Name,inserted.Price,inserted.Unit,inserted.IsLoose,inserted.IsKOT WHERE Id=@id AND Active=1 AND Stock>=@q')).recordset[0];
          if (!r) throw new Error(`Insufficient stock for ${itemInfo.Name} (#${l.id})`);
        } else {
          r = (await new sql.Request(tx).input('id', sql.Int, l.id).input('q', sql.Decimal(12, 3), qty)
            .query('UPDATE Items SET Stock=Stock-@q OUTPUT inserted.Id,inserted.Name,inserted.Price,inserted.CostPrice,inserted.Unit,inserted.IsLoose,inserted.IsKOT WHERE Id=@id AND Active=1 AND Stock>=@q')).recordset[0];
          if (!r) throw new Error(`Insufficient stock for ${itemInfo.Name} (#${l.id})`);
          sellPrice = r.Price;
          costPrice = r.CostPrice || 0;

          // Deduct FIFO from ItemBatches if batches exist
          const openBatches = (await new sql.Request(tx).input('iid', sql.Int, l.id)
            .query('SELECT Id, Qty FROM ItemBatches WHERE ItemId=@iid AND Qty>0 ORDER BY CreatedAt ASC, Id ASC')).recordset;
          let rem = qty;
          for (const ob of openBatches) {
            if (rem <= 0) break;
            const take = Math.min(rem, +ob.Qty);
            await new sql.Request(tx).input('bid', sql.Int, ob.Id).input('t', sql.Decimal(12, 3), take)
              .query('UPDATE ItemBatches SET Qty=Qty-@t WHERE Id=@bid');
            rem = Math.round((rem - take) * 1000) / 1000;
          }
        }
      }

      const lt = r2(sellPrice * qty * (1 - disc / 100)); subtotal += lt;
      out.push({ id: r.Id, name: r.Name, price: sellPrice, costPrice, batchId, qty, disc, total: lt, unit: r.Unit || 'pcs', isLoose: Boolean(r.IsLoose), isKot: Boolean(r.IsKOT) });
    }
    subtotal = r2(subtotal);
    const discAmount = r2(Math.max(0, Math.min(subtotal, +billDiscount || 0)));
    const total = r2(Math.max(0, subtotal - discAmount));

    // Check high discount threshold & optional Manager PIN approval
    const stSec = await getSettings();
    const maxDiscPct = Math.max(0, Math.min(100, +(stSec.maxCashierDiscountPct ?? 10) || 10));
    const billDiscPct = subtotal > 0 ? (discAmount / subtotal) * 100 : 0;
    const hasHighLineDisc = out.some(x => (+x.disc || 0) > maxDiscPct);
    const isHighDiscount = billDiscPct > maxDiscPct || hasHighLineDisc;
    let highDiscApprovedBy = null;
    if (isHighDiscount && session.role === C && stSec.managerPinEnabled === '1' && stSec.requirePinForHighDisc !== '0') {
      highDiscApprovedBy = await verifyManagerPinInternal(managerPin);
    }

    const method = (paymentMethod || 'Cash').trim();
    let finalPaid = +paid || 0;
    let finalBalance = 0;
    let finalCashAmt = 0;
    let finalCardAmt = 0;
    let customerName = null;

    if (method === 'Card') {
      finalPaid = total;
      finalCardAmt = total;
    } else if (method === 'Split') {
      finalCashAmt = r2(+cashAmount || 0);
      finalCardAmt = r2(+cardAmount || 0);
      if (finalCashAmt + finalCardAmt < total) throw new Error('Total received (Cash + Card) is less than invoice total');
      finalPaid = r2(finalCashAmt + finalCardAmt);
      finalBalance = r2(Math.max(0, finalPaid - total));
    } else if (method === 'Credit') {
      if (!customerId) throw new Error('Customer account must be selected for Credit Sale');
      const cust = (await new sql.Request(tx).input('cid', sql.Int, customerId)
        .query('SELECT Id, Name, CreditBalance, CreditLimit FROM Customers WHERE Id=@cid AND Active=1')).recordset[0];
      if (!cust) throw new Error('Customer account not found');
      if (cust.CreditBalance + total > cust.CreditLimit) {
        throw new Error(`Credit limit exceeded! Limit: LKR ${cust.CreditLimit}, Current Balance: LKR ${cust.CreditBalance}`);
      }
      await new sql.Request(tx).input('cid', sql.Int, customerId).input('t', sql.Decimal(12, 2), total)
        .query('UPDATE Customers SET CreditBalance = CreditBalance + @t WHERE Id=@cid');
      finalPaid = 0;
      finalBalance = 0;
      customerName = cust.Name;
    } else { // Default: Cash
      if (!(finalPaid >= total)) throw new Error('Cash received is less than the total');
      finalCashAmt = total;
      finalBalance = r2(Math.max(0, finalPaid - total));
    }

    // Link sale to current cashier shift if available
    if (shiftId) {
      const cashPart = method === 'Cash' ? total : (method === 'Split' ? Math.min(total, finalCashAmt) : 0);
      const cardPart = method === 'Card' ? total : (method === 'Split' ? finalCardAmt : 0);
      const creditPart = method === 'Credit' ? total : 0;
      await new sql.Request(tx)
        .input('sid', sql.Int, shiftId)
        .input('cs', sql.Decimal(12, 2), cashPart)
        .input('cd', sql.Decimal(12, 2), cardPart)
        .input('cr', sql.Decimal(12, 2), creditPart)
        .query('UPDATE Shifts SET CashSales = CashSales + @cs, CardSales = CardSales + @cd, CreditSales = CreditSales + @cr WHERE Id=@sid');
    }

    const sale = (await new sql.Request(tx)
      .input('c', sql.Int, session.id)
      .input('t', sql.Decimal(12, 2), total)
      .input('p', sql.Decimal(12, 2), finalPaid)
      .input('b', sql.Decimal(12, 2), finalBalance)
      .input('m', sql.NVarChar, method)
      .input('d', sql.Decimal(12, 2), discAmount)
      .input('ca', sql.Decimal(12, 2), finalCashAmt)
      .input('cda', sql.Decimal(12, 2), finalCardAmt)
      .input('cid', sql.Int, customerId ? +customerId : null)
      .input('cn', sql.NVarChar, customerName)
      .input('sid', sql.Int, shiftId ? +shiftId : null)
      .query(`INSERT INTO Sales(CashierId,Total,Paid,Balance,PaymentMethod,Discount,CashAmount,CardAmount,CustomerId,CustomerName,ShiftId,Status) 
              OUTPUT inserted.Id 
              VALUES(@c,@t,@p,@b,@m,@d,@ca,@cda,@cid,@cn,@sid,'Completed')`)).recordset[0].Id;
    
    const invoiceNo = 'INV-' + String(sale).padStart(6, '0');
    await new sql.Request(tx).input('i', sql.NVarChar, invoiceNo).input('id', sql.Int, sale).query('UPDATE Sales SET InvoiceNo=@i WHERE Id=@id');
    for (const l of out) {
      await new sql.Request(tx).input('s', sql.Int, sale).input('i', sql.Int, l.id).input('n', sql.NVarChar, l.name)
        .input('q', sql.Decimal(12, 3), l.qty).input('u', sql.Decimal(12, 2), l.price).input('d', sql.Decimal(5, 2), l.disc).input('t', sql.Decimal(12, 2), l.total)
        .input('unit', sql.NVarChar, l.unit || 'pcs')
        .input('bid', sql.Int, l.batchId || null)
        .input('cp', sql.Decimal(12, 2), l.costPrice || 0)
        .query('INSERT INTO SaleItems(SaleId,ItemId,ItemName,Qty,UnitPrice,DiscountPct,LineTotal,Unit,BatchId,CostPrice) VALUES(@s,@i,@n,@q,@u,@d,@t,@unit,@bid,@cp)');

      if (l.isReload && l.reloadInfo) {
        const rNo = 'RLD-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
        await new sql.Request(tx)
          .input('rno', sql.NVarChar, rNo)
          .input('p', sql.NVarChar, l.reloadInfo.provider || 'Dialog')
          .input('m', sql.NVarChar, l.reloadInfo.mobileNo || '')
          .input('t', sql.NVarChar, l.reloadInfo.reloadType || 'Call Reload')
          .input('pkg', sql.NVarChar, l.reloadInfo.packageDetails || null)
          .input('a', sql.Decimal(12, 2), l.price)
          .input('sid', sql.Int, sale)
          .input('inv', sql.NVarChar, invoiceNo)
          .input('cid', sql.Int, session.id)
          .input('cname', sql.NVarChar, session.fullName || session.username)
          .input('pm', sql.NVarChar, method)
          .input('shift', sql.Int, shiftId ? +shiftId : null)
          .input('notes', sql.NVarChar, l.reloadInfo.notes || null)
          .query(`INSERT INTO MobileReloads(ReloadNo, Provider, MobileNo, ReloadType, PackageDetails, Amount, SaleId, InvoiceNo, CashierId, CashierName, PaymentMethod, ShiftId, Status, Notes)
                  VALUES(@rno, @p, @m, @t, @pkg, @a, @sid, @inv, @cid, @cname, @pm, @shift, 'Completed', @notes)`);
      }
    }
    await tx.commit();
    if (isHighDiscount) {
      await logAudit({
        action: 'HIGH_DISCOUNT',
        target: invoiceNo,
        details: `Bill Disc: LKR ${discAmount.toFixed(2)} (${billDiscPct.toFixed(1)}%), Total: LKR ${total.toFixed(2)}`,
        approvedBy: highDiscApprovedBy || (session.role !== C ? session.fullName : null),
        severity: 'WARN'
      });
    }
    const st = await getSettings();
    return {
      invoiceNo,
      createdAt: new Date().toISOString(),
      cashier: session.fullName,
      lines: out,
      subtotal,
      discount: discAmount,
      total,
      paid: finalPaid,
      balance: finalBalance,
      paymentMethod: method,
      cashAmount: finalCashAmt,
      cardAmount: finalCardAmt,
      customerName,
      kotNote: (kotNote || '').trim(),
      shopSettings: {
        shopType: st.shopType || 'restaurant',
        shopName: st.shopName || 'Kade POS Supermarket & Cafe',
        shopTagline: st.shopTagline || 'Fresh Quality Groceries & Food',
        shopAddress: st.shopAddress || 'No 124, High Level Road, Colombo 03',
        shopPhone: st.shopPhone || '071 234 5678 / 011 234 5678',
        shopTaxNo: st.shopTaxNo || 'BR-2024-99881',
        receiptHeader: st.receiptHeader || 'WELCOME TO KADE POS',
        receiptFooter: st.receiptFooter || 'Thank you for shopping with us! Please come again.',
        receiptPaperWidth: st.receiptPaperWidth || '80mm',
        receiptAutoPrint: st.receiptAutoPrint !== '0' ? '1' : '0',
        cashierPrinter: st.cashierPrinter || '',
        kotEnabled: st.kotEnabled !== '0' ? '1' : '0',
        kotPrinter: st.kotPrinter || '',
        kotPaperWidth: st.kotPaperWidth || '80mm'
      }
    };
  } catch (e) { await tx.rollback().catch(() => {}); throw e; }
});

/* ---------- Shift Management & Cash Reconciliation Handlers ---------- */
async function closeShiftAuto(shift) {
  const shiftId = shift.Id;
  const petty = (await pool.request().input('sid', sql.Int, shiftId)
    .query('SELECT * FROM PettyCash WHERE ShiftId = @sid')).recordset;
  const pettyIn = petty.filter(p => p.Type === 'IN').reduce((a, b) => a + (+b.Amount || 0), 0);
  const pettyOut = petty.filter(p => p.Type === 'OUT').reduce((a, b) => a + (+b.Amount || 0), 0);

  const salesAgg = (await pool.request()
    .input('sid', sql.Int, shiftId)
    .input('openedAt', shift.OpenedAt)
    .query(`
      SELECT 
        ISNULL(SUM(CASE WHEN PaymentMethod='Cash' THEN Total WHEN PaymentMethod='Split' THEN CashAmount ELSE 0 END), 0) CashSales,
        ISNULL(SUM(CASE WHEN PaymentMethod='Card' THEN Total WHEN PaymentMethod='Split' THEN CardAmount ELSE 0 END), 0) CardSales,
        ISNULL(SUM(CASE WHEN PaymentMethod='Credit' THEN Total ELSE 0 END), 0) CreditSales
      FROM Sales
      WHERE (ShiftId = @sid OR (ShiftId IS NULL AND CashierId = ${shift.CashierId} AND CreatedAt >= @openedAt))
    `)).recordset[0] || {};

  const debtCash = (await pool.request()
    .input('openedAt', shift.OpenedAt)
    .query("SELECT ISNULL(SUM(Amount), 0) Total FROM CustomerPayments WHERE PaymentMethod = 'Cash' AND CreatedAt >= @openedAt"))
    .recordset[0]?.Total || 0;

  const cashRefunds = (await pool.request()
    .input('openedAt', shift.OpenedAt)
    .query("SELECT ISNULL(SUM(RefundTotal), 0) Total FROM SaleReturns WHERE RefundMethod = 'Cash' AND CreatedAt >= @openedAt"))
    .recordset[0]?.Total || 0;

  const startFloat = +shift.StartingFloat || 0;
  const cashSales = Math.max(+shift.CashSales || 0, +salesAgg.CashSales || 0);
  const cardSales = Math.max(+shift.CardSales || 0, +salesAgg.CardSales || 0);
  const creditSales = Math.max(+shift.CreditSales || 0, +salesAgg.CreditSales || 0);
  const expected = r2(startFloat + pettyIn + cashSales + debtCash - cashRefunds - pettyOut);

  const note = (shift.Notes ? shift.Notes + ' | ' : '') + 'Auto-balanced & renewed at 12:00 AM';

  await pool.request()
    .input('sid', sql.Int, shiftId)
    .input('act', sql.Decimal(12, 2), expected)
    .input('exp', sql.Decimal(12, 2), expected)
    .input('cs', sql.Decimal(12, 2), cashSales)
    .input('cd', sql.Decimal(12, 2), cardSales)
    .input('cr', sql.Decimal(12, 2), creditSales)
    .input('pin', sql.Decimal(12, 2), pettyIn)
    .input('pout', sql.Decimal(12, 2), pettyOut)
    .input('not', sql.NVarChar, note)
    .query(`UPDATE Shifts 
            SET ClosedAt = SYSDATETIME(),
                CashSales = @cs, CardSales = @cd, CreditSales = @cr,
                PettyIn = @pin, PettyOut = @pout,
                ActualCash = @act, ExpectedCash = @exp, Difference = 0,
                Notes = @not, Status = 'Closed'
            WHERE Id = @sid`);
  return expected;
}

async function runAutoMidnightRollover(targetUserId = null) {
  if (!pool || !pool.connected) return false;
  const s = await getSettings();
  if (s.shiftMode !== 'auto_midnight') return false;

  const defaultFloat = Math.max(0, +(s.shiftAutoDefaultFloat ?? 5000) || 0);
  const carryForward = s.shiftAutoFloatType === 'carry_forward';

  // Close any open shifts from previous calendar days
  const staleShifts = (await pool.request().query(`
    SELECT * FROM Shifts
    WHERE Status = 'Open' AND CAST(OpenedAt AS DATE) < CAST(SYSDATETIME() AS DATE)
  `)).recordset;

  for (const sh of staleShifts) {
    const closingExpected = await closeShiftAuto(sh);
    const nextFloat = carryForward ? Math.max(0, closingExpected) : defaultFloat;
    await pool.request()
      .input('c', sql.Int, sh.CashierId)
      .input('f', sql.Decimal(12, 2), nextFloat)
      .input('n', sql.NVarChar, 'Auto-opened at 12:00 AM daily renewal')
      .query("INSERT INTO Shifts(CashierId, StartingFloat, Notes, Status) VALUES(@c, @f, @n, 'Open')");
  }

  // If a user is active and no open shift exists at all, auto-open today's shift
  if (targetUserId) {
    const anyOpen = (await pool.request().query("SELECT TOP 1 Id FROM Shifts WHERE Status='Open'")).recordset[0];
    if (!anyOpen) {
      let nextFloat = defaultFloat;
      if (carryForward) {
        const lastClosed = (await pool.request().query("SELECT TOP 1 ExpectedCash FROM Shifts WHERE Status='Closed' ORDER BY Id DESC")).recordset[0];
        if (lastClosed && lastClosed.ExpectedCash != null) nextFloat = Math.max(0, +lastClosed.ExpectedCash);
      }
      await pool.request()
        .input('c', sql.Int, targetUserId)
        .input('f', sql.Decimal(12, 2), nextFloat)
        .input('n', sql.NVarChar, 'Auto-opened for today (12:00 AM Auto Mode)')
        .query("INSERT INTO Shifts(CashierId, StartingFloat, Notes, Status) VALUES(@c, @f, @n, 'Open')");
    }
  }
  return true;
}

let shiftMidnightTimer = null;
function initShiftMidnightScheduler() {
  clearInterval(shiftMidnightTimer);
  setTimeout(() => { runAutoMidnightRollover().catch(() => {}); }, 5000);
  shiftMidnightTimer = setInterval(() => {
    runAutoMidnightRollover().catch(() => {});
  }, 60 * 1000);
}

handle('shifts:getConfig', ALL, async () => {
  const s = await getSettings();
  return {
    shiftMode: s.shiftMode === 'auto_midnight' ? 'auto_midnight' : 'manual',
    autoFloatType: s.shiftAutoFloatType === 'carry_forward' ? 'carry_forward' : 'fixed',
    autoDefaultFloat: Math.max(0, +(s.shiftAutoDefaultFloat ?? 5000) || 0)
  };
});

handle('shifts:setConfig', MA, async ({ shiftMode = 'manual', autoFloatType = 'fixed', autoDefaultFloat = 5000 }) => {
  const cleanMode = shiftMode === 'auto_midnight' ? 'auto_midnight' : 'manual';
  const cleanFloatType = autoFloatType === 'carry_forward' ? 'carry_forward' : 'fixed';
  const cleanFloat = Math.max(0, +autoDefaultFloat || 0);

  await setSetting('shiftMode', cleanMode);
  await setSetting('shiftAutoFloatType', cleanFloatType);
  await setSetting('shiftAutoDefaultFloat', cleanFloat);

  if (cleanMode === 'auto_midnight') {
    await runAutoMidnightRollover(session.id).catch(() => {});
  }
  return { shiftMode: cleanMode, autoFloatType: cleanFloatType, autoDefaultFloat: cleanFloat };
});

handle('shifts:current', ALL, async () => {
  await runAutoMidnightRollover(session.id).catch(() => {});
  const isManagerOrAdmin = session.role === A || session.role === M;
  const row = (await pool.request()
    .input('c', sql.Int, session.id)
    .input('mgr', sql.Int, isManagerOrAdmin ? 1 : 0)
    .query(`SELECT TOP 1 s.*, u.FullName CashierName 
            FROM Shifts s 
            JOIN Users u ON u.Id = s.CashierId 
            WHERE (s.CashierId = @c OR @mgr = 1) AND s.Status = 'Open' 
            ORDER BY (CASE WHEN s.CashierId = @c THEN 0 ELSE 1 END), s.Id DESC`)).recordset[0];
  if (!row) return null;

  const sid = row.Id;
  const openedAt = row.OpenedAt;

  // 1. Petty cash entries (Float additions / top-ups & expenses)
  const petty = (await pool.request()
    .input('sid', sql.Int, sid)
    .query('SELECT * FROM PettyCash WHERE ShiftId = @sid ORDER BY Id DESC')).recordset;

  // 2. Sales during this shift
  const salesAgg = (await pool.request()
    .input('sid', sql.Int, sid)
    .input('openedAt', openedAt)
    .query(`
      SELECT 
        COUNT(Id) BillsCount,
        ISNULL(SUM(CASE WHEN PaymentMethod='Cash' THEN Total WHEN PaymentMethod='Split' THEN CashAmount ELSE 0 END), 0) CashSales,
        ISNULL(SUM(CASE WHEN PaymentMethod='Card' THEN Total WHEN PaymentMethod='Split' THEN CardAmount ELSE 0 END), 0) CardSales,
        ISNULL(SUM(CASE WHEN PaymentMethod='Credit' THEN Total ELSE 0 END), 0) CreditSales,
        ISNULL(SUM(Total), 0) TotalSales
      FROM Sales
      WHERE (ShiftId = @sid OR (ShiftId IS NULL AND CashierId = ${row.CashierId} AND CreatedAt >= @openedAt))
    `)).recordset[0] || {};

  // 3. Customer credit payments collected in cash during shift
  const debtCash = (await pool.request()
    .input('openedAt', openedAt)
    .query("SELECT ISNULL(SUM(Amount), 0) Total FROM CustomerPayments WHERE PaymentMethod = 'Cash' AND CreatedAt >= @openedAt"))
    .recordset[0]?.Total || 0;

  // 4. Sales returns refunded in cash during shift
  const cashRefunds = (await pool.request()
    .input('openedAt', openedAt)
    .query("SELECT ISNULL(SUM(RefundTotal), 0) Total FROM SaleReturns WHERE RefundMethod = 'Cash' AND CreatedAt >= @openedAt"))
    .recordset[0]?.Total || 0;

  const pettyIn = petty.filter(p => p.Type === 'IN').reduce((acc, p) => acc + (+p.Amount || 0), 0);
  const pettyOut = petty.filter(p => p.Type === 'OUT').reduce((acc, p) => acc + (+p.Amount || 0), 0);

  const startFloat = +row.StartingFloat || 0;
  const cashSales = Math.max(+row.CashSales || 0, +salesAgg.CashSales || 0);
  const cardSales = Math.max(+row.CardSales || 0, +salesAgg.CardSales || 0);
  const creditSales = Math.max(+row.CreditSales || 0, +salesAgg.CreditSales || 0);

  // Expected Cash = Starting Float + Float Additions (Petty In) + Cash Sales + Customer Repayments (Cash) - Cash Refunds - Expenses (Petty Out)
  const expectedCash = r2(startFloat + pettyIn + cashSales + debtCash - cashRefunds - pettyOut);

  // Recent 10 cash transactions for this shift
  const recentSales = (await pool.request()
    .input('sid', sql.Int, sid)
    .input('openedAt', openedAt)
    .query(`
      SELECT TOP 10 
        InvoiceNo as Ref,
        CONVERT(VARCHAR(19), CreatedAt, 120) CreatedAt,
        PaymentMethod,
        Total,
        CASE WHEN PaymentMethod='Cash' THEN Total WHEN PaymentMethod='Split' THEN CashAmount ELSE 0 END as CashAmount
      FROM Sales
      WHERE (ShiftId = @sid OR (ShiftId IS NULL AND CashierId = ${row.CashierId} AND CreatedAt >= @openedAt))
      ORDER BY Id DESC
    `)).recordset;

  return {
    ...row,
    StartingFloat: startFloat,
    CashSales: cashSales,
    CardSales: cardSales,
    CreditSales: creditSales,
    PettyIn: pettyIn,
    PettyOut: pettyOut,
    CustomerDebtCash: debtCash,
    CashRefunds: cashRefunds,
    BillsCount: salesAgg.BillsCount || 0,
    TotalSales: salesAgg.TotalSales || 0,
    ExpectedCash: expectedCash,
    petty,
    recentSales
  };
});

handle('shifts:open', ALL, async ({ startingFloat = 0, notes = '' }) => {
  const openShift = (await pool.request()
    .input('c', sql.Int, session.id)
    .query("SELECT TOP 1 Id FROM Shifts WHERE CashierId=@c AND Status='Open'")).recordset[0];
  if (openShift) throw new Error('You already have an active open shift (Shift #' + openShift.Id + ')');
  const flt = Math.max(0, +startingFloat || 0);
  const r = (await pool.request()
    .input('c', sql.Int, session.id)
    .input('f', sql.Decimal(12, 2), flt)
    .input('n', sql.NVarChar, notes?.trim() || null)
    .query(`INSERT INTO Shifts(CashierId, StartingFloat, Notes, Status) 
            OUTPUT inserted.* 
            VALUES(@c, @f, @n, 'Open')`)).recordset[0];
  return r;
});

handle('shifts:updateFloat', ALL, async ({ shiftId, startingFloat, reason = '' }) => {
  const newFloat = Math.max(0, +startingFloat || 0);
  const shift = (await pool.request().input('sid', sql.Int, shiftId)
    .query("SELECT * FROM Shifts WHERE Id=@sid AND Status='Open'")).recordset[0];
  if (!shift) throw new Error('Active open shift not found');
  
  const oldFloat = +shift.StartingFloat || 0;
  const note = `Float adjusted from LKR ${oldFloat.toFixed(2)} to LKR ${newFloat.toFixed(2)}${reason ? ' (' + reason.trim() + ')' : ''} by ${session.fullName || session.username}`;

  await pool.request()
    .input('sid', sql.Int, shiftId)
    .input('f', sql.Decimal(12, 2), newFloat)
    .input('n', sql.NVarChar, (shift.Notes ? shift.Notes + ' | ' : '') + note)
    .query('UPDATE Shifts SET StartingFloat = @f, Notes = @n WHERE Id = @sid');

  return { success: true, startingFloat: newFloat };
});

handle('shifts:pettyCash', ALL, async ({ shiftId, type, amount, reason }) => {
  const amt = Math.max(0.01, +amount || 0);
  const cleanType = (type || 'OUT').toUpperCase();
  if (!['IN', 'OUT'].includes(cleanType)) throw new Error('Invalid petty cash type');
  if (!reason?.trim()) throw new Error('Reason is required for cash drawer transaction');
  
  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    await new sql.Request(tx)
      .input('sid', sql.Int, shiftId)
      .input('typ', sql.NVarChar, cleanType)
      .input('amt', sql.Decimal(12, 2), amt)
      .input('rea', sql.NVarChar, reason.trim())
      .input('rec', sql.NVarChar, session.fullName || session.username)
      .query('INSERT INTO PettyCash(ShiftId, Type, Amount, Reason, RecordedBy) VALUES(@sid, @typ, @amt, @rea, @rec)');

    if (cleanType === 'IN') {
      await new sql.Request(tx).input('sid', sql.Int, shiftId).input('amt', sql.Decimal(12, 2), amt)
        .query('UPDATE Shifts SET PettyIn = PettyIn + @amt WHERE Id=@sid');
    } else {
      await new sql.Request(tx).input('sid', sql.Int, shiftId).input('amt', sql.Decimal(12, 2), amt)
        .query('UPDATE Shifts SET PettyOut = PettyOut + @amt WHERE Id=@sid');
    }
    await tx.commit();
    return { success: true };
  } catch (err) {
    await tx.rollback().catch(() => {});
    throw err;
  }
});

handle('shifts:close', ALL, async ({ shiftId, actualCash, notes, denominations }) => {
  const shift = (await pool.request().input('sid', sql.Int, shiftId)
    .query("SELECT * FROM Shifts WHERE Id=@sid AND Status='Open'")).recordset[0];
  if (!shift) throw new Error('Active open shift not found');

  const act = Math.max(0, +actualCash || 0);
  
  const petty = (await pool.request().input('sid', sql.Int, shiftId)
    .query('SELECT * FROM PettyCash WHERE ShiftId = @sid')).recordset;
  const pettyIn = petty.filter(p => p.Type === 'IN').reduce((a, b) => a + (+b.Amount || 0), 0);
  const pettyOut = petty.filter(p => p.Type === 'OUT').reduce((a, b) => a + (+b.Amount || 0), 0);

  const salesAgg = (await pool.request()
    .input('sid', sql.Int, shiftId)
    .input('openedAt', shift.OpenedAt)
    .query(`
      SELECT 
        COUNT(Id) BillsCount,
        ISNULL(SUM(CASE WHEN PaymentMethod='Cash' THEN Total WHEN PaymentMethod='Split' THEN CashAmount ELSE 0 END), 0) CashSales,
        ISNULL(SUM(CASE WHEN PaymentMethod='Card' THEN Total WHEN PaymentMethod='Split' THEN CardAmount ELSE 0 END), 0) CardSales,
        ISNULL(SUM(CASE WHEN PaymentMethod='Credit' THEN Total ELSE 0 END), 0) CreditSales
      FROM Sales
      WHERE (ShiftId = @sid OR (ShiftId IS NULL AND CashierId = ${shift.CashierId} AND CreatedAt >= @openedAt))
    `)).recordset[0] || {};

  const debtCash = (await pool.request()
    .input('openedAt', shift.OpenedAt)
    .query("SELECT ISNULL(SUM(Amount), 0) Total FROM CustomerPayments WHERE PaymentMethod = 'Cash' AND CreatedAt >= @openedAt"))
    .recordset[0]?.Total || 0;

  const cashRefunds = (await pool.request()
    .input('openedAt', shift.OpenedAt)
    .query("SELECT ISNULL(SUM(RefundTotal), 0) Total FROM SaleReturns WHERE RefundMethod = 'Cash' AND CreatedAt >= @openedAt"))
    .recordset[0]?.Total || 0;

  const startFloat = +shift.StartingFloat || 0;
  const cashSales = Math.max(+shift.CashSales || 0, +salesAgg.CashSales || 0);
  const cardSales = Math.max(+shift.CardSales || 0, +salesAgg.CardSales || 0);
  const creditSales = Math.max(+shift.CreditSales || 0, +salesAgg.CreditSales || 0);

  const expected = r2(startFloat + pettyIn + cashSales + debtCash - cashRefunds - pettyOut);
  const diff = r2(act - expected);

  let combinedNotes = notes?.trim() || '';
  if (denominations) {
    combinedNotes += (combinedNotes ? ' | ' : '') + `Count: ${denominations}`;
  }

  await pool.request()
    .input('sid', sql.Int, shiftId)
    .input('act', sql.Decimal(12, 2), act)
    .input('exp', sql.Decimal(12, 2), expected)
    .input('diff', sql.Decimal(12, 2), diff)
    .input('cs', sql.Decimal(12, 2), cashSales)
    .input('cd', sql.Decimal(12, 2), cardSales)
    .input('cr', sql.Decimal(12, 2), creditSales)
    .input('pin', sql.Decimal(12, 2), pettyIn)
    .input('pout', sql.Decimal(12, 2), pettyOut)
    .input('not', sql.NVarChar, combinedNotes || null)
    .query(`UPDATE Shifts 
            SET ClosedAt = SYSDATETIME(), 
                CashSales = @cs,
                CardSales = @cd,
                CreditSales = @cr,
                PettyIn = @pin,
                PettyOut = @pout,
                ActualCash = @act, 
                ExpectedCash = @exp, 
                Difference = @diff, 
                Notes = @not, 
                Status = 'Closed' 
            WHERE Id = @sid`);

  const closedShift = (await pool.request().input('sid', sql.Int, shiftId)
    .query('SELECT s.*, u.FullName CashierName FROM Shifts s JOIN Users u ON u.Id=s.CashierId WHERE s.Id=@sid')).recordset[0];
  const st = await getSettings();
  return {
    shift: {
      ...closedShift,
      CustomerDebtCash: debtCash,
      CashRefunds: cashRefunds,
      BillsCount: salesAgg.BillsCount || 0
    },
    shopSettings: {
      shopName: st.shopName || 'Kade POS',
      shopAddress: st.shopAddress || '',
      shopPhone: st.shopPhone || '',
      receiptPaperWidth: st.receiptPaperWidth || '80mm',
      receiptHeader: st.receiptHeader || '',
      receiptFooter: st.receiptFooter || ''
    }
  };
});

handle('shifts:history', ALL, async () => {
  const isManagerOrAdmin = session.role === A || session.role === M;
  const rq = pool.request();
  let sqlQ = `
    SELECT s.*, u.FullName CashierName 
    FROM Shifts s 
    JOIN Users u ON u.Id = s.CashierId 
  `;
  if (!isManagerOrAdmin) {
    rq.input('uid', sql.Int, session.id);
    sqlQ += ' WHERE s.CashierId = @uid ';
  }
  sqlQ += ' ORDER BY s.Id DESC ';
  return (await rq.query(sqlQ)).recordset;
});

handle('shifts:getDetails', ALL, async ({ shiftId }) => {
  const shift = (await pool.request().input('sid', sql.Int, shiftId)
    .query('SELECT s.*, u.FullName CashierName FROM Shifts s JOIN Users u ON u.Id=s.CashierId WHERE s.Id=@sid')).recordset[0];
  if (!shift) throw new Error('Shift record not found');
  const petty = (await pool.request().input('sid', sql.Int, shiftId)
    .query('SELECT * FROM PettyCash WHERE ShiftId = @sid ORDER BY Id ASC')).recordset;
  const st = await getSettings();
  return {
    shift: { ...shift, petty },
    shopSettings: {
      shopName: st.shopName || 'Kade POS',
      shopAddress: st.shopAddress || '',
      shopPhone: st.shopPhone || '',
      receiptPaperWidth: st.receiptPaperWidth || '80mm',
      receiptHeader: st.receiptHeader || '',
      receiptFooter: st.receiptFooter || ''
    }
  };
});

/* ---------- Invoice Returns, Refunds & Bill Lookup Handlers ---------- */
handle('sales:recent', ALL, async () => {
  return (await pool.request().query(`
    SELECT TOP 30 s.Id, s.InvoiceNo, CONVERT(VARCHAR(19), s.CreatedAt, 120) CreatedAt,
           u.FullName Cashier, s.PaymentMethod, s.Total, s.Paid, s.Balance, s.Discount,
           s.CashAmount, s.CardAmount, s.CustomerName, s.Status,
           (SELECT COUNT(*) FROM SaleItems WHERE SaleId = s.Id) ItemsCount
    FROM Sales s
    JOIN Users u ON u.Id = s.CashierId
    ORDER BY s.Id DESC
  `)).recordset;
});

handle('sales:getByInvoice', ALL, async ({ invoiceNo }) => {
  if (!invoiceNo?.trim()) throw new Error('Invoice number required');
  const inv = invoiceNo.trim().toUpperCase();
  const sale = (await pool.request().input('inv', sql.NVarChar, inv)
    .query(`SELECT s.*, u.FullName Cashier 
            FROM Sales s 
            JOIN Users u ON u.Id = s.CashierId 
            WHERE s.InvoiceNo = @inv`)).recordset[0];
  if (!sale) throw new Error('Invoice not found: ' + inv);
  const items = (await pool.request().input('sid', sql.Int, sale.Id)
    .query('SELECT * FROM SaleItems WHERE SaleId = @sid ORDER BY Id ASC')).recordset;
  const st = await getSettings();
  return {
    sale,
    items,
    shopSettings: {
      shopName: st.shopName || 'Kade POS Supermarket & Cafe',
      shopTagline: st.shopTagline || 'Fresh Quality Groceries & Food',
      shopAddress: st.shopAddress || 'No 124, High Level Road, Colombo 03',
      shopPhone: st.shopPhone || '071 234 5678 / 011 234 5678',
      shopTaxNo: st.shopTaxNo || 'BR-2024-99881',
      receiptHeader: st.receiptHeader || 'TAX INVOICE / OFFICIAL RECEIPT',
      receiptFooter: st.receiptFooter || 'Thank you for shopping with us! Please come again.',
      receiptPaperWidth: st.receiptPaperWidth || '80mm',
      receiptAutoPrint: st.receiptAutoPrint !== '0' ? '1' : '0'
    }
  };
});

handle('sales:refund', ALL, async ({ saleId, items, reason, refundMethod = 'Cash', managerPin = null }) => {
  if (!Array.isArray(items) || !items.length) throw new Error('Select items to return');
  const stSec = await getSettings();
  let returnApprovedBy = null;
  if (session.role === C && stSec.managerPinEnabled === '1' && stSec.requirePinForRefund !== '0') {
    returnApprovedBy = await verifyManagerPinInternal(managerPin);
  }
  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    const sale = (await new sql.Request(tx).input('id', sql.Int, saleId)
      .query('SELECT * FROM Sales WHERE Id=@id')).recordset[0];
    if (!sale) throw new Error('Sale not found');

    const pad = n => String(n).padStart(2, '0');
    const d = new Date();
    const retNo = `RET-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${Math.floor(1000 + Math.random() * 9000)}`;

    let refundTotal = 0;
    const validatedItems = [];
    for (const it of items) {
      const origItem = (await new sql.Request(tx)
        .input('sid', sql.Int, saleId)
        .input('iid', sql.Int, it.itemId)
        .query('SELECT * FROM SaleItems WHERE SaleId=@sid AND ItemId=@iid')).recordset[0];
      if (!origItem) throw new Error('Item was not part of this sale');
      const retQty = Math.round((parseFloat(it.qty) || 0) * 1000) / 1000;
      if (!(retQty > 0.0001) || retQty > origItem.Qty) throw new Error(`Invalid return quantity for ${origItem.ItemName}`);
      const lineRefund = r2(origItem.UnitPrice * retQty * (1 - (origItem.DiscountPct || 0) / 100));
      refundTotal += lineRefund;
      validatedItems.push({
        itemId: origItem.ItemId,
        itemName: origItem.ItemName,
        qty: retQty,
        unitPrice: origItem.UnitPrice,
        lineTotal: lineRefund,
        unit: origItem.Unit || 'pcs'
      });
    }
    refundTotal = r2(refundTotal);

    const retId = (await new sql.Request(tx)
      .input('rn', sql.NVarChar, retNo)
      .input('sid', sql.Int, saleId)
      .input('inv', sql.NVarChar, sale.InvoiceNo)
      .input('cid', sql.Int, session.id)
      .input('tot', sql.Decimal(12, 2), refundTotal)
      .input('m', sql.NVarChar, refundMethod)
      .input('rea', sql.NVarChar, reason?.trim() || 'Customer Return')
      .query(`INSERT INTO SaleReturns(ReturnNo, SaleId, InvoiceNo, CashierId, RefundTotal, RefundMethod, Reason) 
              OUTPUT inserted.Id 
              VALUES(@rn, @sid, @inv, @cid, @tot, @m, @rea)`)).recordset[0].Id;

    for (const v of validatedItems) {
      await new sql.Request(tx)
        .input('rid', sql.Int, retId)
        .input('iid', sql.Int, v.itemId)
        .input('inm', sql.NVarChar, v.itemName)
        .input('q', sql.Decimal(12, 3), v.qty)
        .input('u', sql.Decimal(12, 2), v.unitPrice)
        .input('t', sql.Decimal(12, 2), v.lineTotal)
        .input('unit', sql.NVarChar, v.unit)
        .query('INSERT INTO SaleReturnItems(ReturnId, ItemId, ItemName, Qty, UnitPrice, LineTotal, Unit) VALUES(@rid, @iid, @inm, @q, @u, @t, @unit)');

      // RESTORE STOCK TO INVENTORY!
      await new sql.Request(tx)
        .input('iid', sql.Int, v.itemId)
        .input('q', sql.Decimal(12, 3), v.qty)
        .query('UPDATE Items SET Stock = Stock + @q WHERE Id=@iid');
    }

    await new sql.Request(tx).input('sid', sql.Int, saleId)
      .query("UPDATE Sales SET Status = 'Refunded' WHERE Id=@sid");

    await tx.commit();
    await logAudit({
      action: 'CUSTOMER_REFUND',
      target: `${sale.InvoiceNo} (${retNo})`,
      details: `Refunded LKR ${refundTotal.toFixed(2)} via ${refundMethod} · Reason: ${reason?.trim() || 'Customer Return'}`,
      approvedBy: returnApprovedBy || (session.role !== C ? session.fullName : null),
      severity: 'CRITICAL'
    });
    return {
      success: true,
      returnNo: retNo,
      invoiceNo: sale.InvoiceNo,
      refundTotal,
      refundMethod,
      items: validatedItems,
      cashier: session.fullName
    };
  } catch (e) {
    await tx.rollback().catch(() => {});
    throw e;
  }
});

/* ---------- Customer Accounts & Credit Ledger Handlers ---------- */
handle('customers:list', ALL, async () => {
  return (await pool.request().query('SELECT * FROM Customers WHERE Active=1 ORDER BY Name ASC')).recordset;
});

handle('customers:save', MA, async ({ id, name, phone, address, creditLimit = 10000 }) => {
  if (!name?.trim()) throw new Error('Customer name is required');
  const lim = Math.max(0, +creditLimit || 0);
  const rq = pool.request()
    .input('n', sql.NVarChar, name.trim())
    .input('p', sql.NVarChar, phone?.trim() || null)
    .input('a', sql.NVarChar, address?.trim() || null)
    .input('l', sql.Decimal(12, 2), lim);
  if (id) {
    await rq.input('id', sql.Int, id).query('UPDATE Customers SET Name=@n, Phone=@p, Address=@a, CreditLimit=@l WHERE Id=@id');
  } else {
    await rq.query('INSERT INTO Customers(Name, Phone, Address, CreditLimit, CreditBalance) VALUES(@n, @p, @a, @l, 0)');
  }
  return { success: true };
});

handle('customers:payment', ALL, async ({ customerId, amount, paymentMethod = 'Cash', note }) => {
  const amt = Math.max(0.01, +amount || 0);
  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    const cust = (await new sql.Request(tx).input('cid', sql.Int, customerId)
      .query('SELECT * FROM Customers WHERE Id=@cid AND Active=1')).recordset[0];
    if (!cust) throw new Error('Customer not found');

    await new sql.Request(tx)
      .input('cid', sql.Int, customerId)
      .input('amt', sql.Decimal(12, 2), amt)
      .input('m', sql.NVarChar, paymentMethod || 'Cash')
      .input('not', sql.NVarChar, note?.trim() || null)
      .input('rec', sql.NVarChar, session.fullName || session.username)
      .query('INSERT INTO CustomerPayments(CustomerId, Amount, PaymentMethod, Note, RecordedBy) VALUES(@cid, @amt, @m, @not, @rec)');

    await new sql.Request(tx)
      .input('cid', sql.Int, customerId)
      .input('amt', sql.Decimal(12, 2), amt)
      .query('UPDATE Customers SET CreditBalance = CASE WHEN CreditBalance >= @amt THEN CreditBalance - @amt ELSE 0 END WHERE Id=@cid');

    await tx.commit();
    return { success: true, customerName: cust.Name, remainingBalance: Math.max(0, cust.CreditBalance - amt) };
  } catch (err) {
    await tx.rollback().catch(() => {});
    throw err;
  }
});

handle('customers:ledger', ALL, async ({ customerId }) => {
  const cust = (await pool.request().input('cid', sql.Int, customerId)
    .query('SELECT * FROM Customers WHERE Id=@cid')).recordset[0];
  if (!cust) throw new Error('Customer not found');

  const sales = (await pool.request().input('cid', sql.Int, customerId)
    .query(`SELECT Id, InvoiceNo, CONVERT(VARCHAR(19), CreatedAt, 120) Date, Total, PaymentMethod, 'Purchase' as Type 
            FROM Sales WHERE CustomerId=@cid ORDER BY Id DESC`)).recordset;

  const payments = (await pool.request().input('cid', sql.Int, customerId)
    .query(`SELECT Id, CONVERT(VARCHAR(19), CreatedAt, 120) Date, Amount as Total, PaymentMethod, Note, 'Payment' as Type, RecordedBy 
            FROM CustomerPayments WHERE CustomerId=@cid ORDER BY Id DESC`)).recordset;

  return { customer: cust, sales, payments };
});

/* ---------- Reports & Analytics Suite ---------- */
const SRANGE = 's.CreatedAt >= CAST(@f AS DATE) AND s.CreatedAt < DATEADD(day,1,CAST(@t AS DATE))';
const GRANGE = 'g.CreatedAt >= CAST(@f AS DATE) AND g.CreatedAt < DATEADD(day,1,CAST(@t AS DATE))';

handle('reports:daily', MA, async p => (await rng(p, pool.request()).query(`
  SELECT CONVERT(VARCHAR(10), s.CreatedAt, 120) [Day], 
         COUNT(*) Bills, 
         ISNULL(SUM(s.Total + s.Discount), 0) GrossTotal,
         ISNULL(SUM(s.Discount), 0) Discount, 
         ISNULL(SUM(s.Total), 0) Total,
         CASE WHEN COUNT(*) > 0 THEN ISNULL(SUM(s.Total), 0) / COUNT(*) ELSE 0 END Aov
  FROM Sales s
  WHERE ${SRANGE}
  GROUP BY CONVERT(VARCHAR(10), s.CreatedAt, 120) 
  ORDER BY [Day] DESC
`)).recordset);

handle('reports:items', MA, async p => (await rng(p, pool.request()).query(`
  SELECT si.ItemName Item, 
         ISNULL(it.Category, 'General') Category,
         ISNULL(it.Barcode, '—') Barcode,
         SUM(si.Qty) Qty, 
         CASE WHEN SUM(si.Qty) > 0 THEN ISNULL(SUM(si.LineTotal), 0) / SUM(si.Qty) ELSE 0 END AvgPrice,
         SUM(si.LineTotal) Total
  FROM SaleItems si 
  JOIN Sales s ON s.Id = si.SaleId 
  LEFT JOIN Items it ON it.Id = si.ItemId
  WHERE ${SRANGE}
  GROUP BY si.ItemName, it.Category, it.Barcode 
  ORDER BY Total DESC
`)).recordset);

handle('reports:categories', MA, async p => (await rng(p, pool.request()).query(`
  SELECT ISNULL(it.Category, 'Uncategorized') Category,
         COUNT(DISTINCT s.Id) Bills,
         SUM(si.Qty) Qty,
         SUM(si.LineTotal) Total
  FROM SaleItems si
  JOIN Sales s ON s.Id = si.SaleId
  LEFT JOIN Items it ON it.Id = si.ItemId
  WHERE ${SRANGE}
  GROUP BY it.Category
  ORDER BY Total DESC
`)).recordset);

handle('reports:invoices', MA, async p => (await rng(p, pool.request()).query(`
  SELECT s.Id,
         s.InvoiceNo,
         CONVERT(VARCHAR(19), s.CreatedAt, 120) CreatedAt,
         u.FullName Cashier,
         s.PaymentMethod,
         ISNULL(s.Total + s.Discount, s.Total) GrossTotal,
         ISNULL(s.Discount, 0) Discount,
         s.Total,
         (SELECT COUNT(*) FROM SaleItems WHERE SaleId = s.Id) ItemsCount
  FROM Sales s
  JOIN Users u ON u.Id = s.CashierId
  WHERE ${SRANGE}
  ORDER BY s.Id DESC
`)).recordset);

handle('reports:cashiers', MA, async p => (await rng(p, pool.request()).query(`
  SELECT u.FullName Cashier, 
         COUNT(s.Id) Bills, 
         ISNULL(SUM(s.Discount), 0) Discount,
         ISNULL(SUM(s.Total), 0) Total,
         CASE WHEN COUNT(s.Id) > 0 THEN ISNULL(SUM(s.Total), 0) / COUNT(s.Id) ELSE 0 END Aov
  FROM Sales s 
  JOIN Users u ON u.Id = s.CashierId 
  WHERE ${SRANGE}
  GROUP BY u.FullName 
  ORDER BY Total DESC
`)).recordset);

handle('reports:payments', MA, async p => (await rng(p, pool.request()).query(`
  SELECT s.PaymentMethod [Method],
         COUNT(s.Id) Bills,
         ISNULL(SUM(s.Discount), 0) Discount,
         ISNULL(SUM(s.Total), 0) Total
  FROM Sales s
  WHERE ${SRANGE}
  GROUP BY s.PaymentMethod
  ORDER BY Total DESC
`)).recordset);

handle('reports:hourly', MA, async p => (await rng(p, pool.request()).query(`
  SELECT DATEPART(hour, s.CreatedAt) [Hour],
         COUNT(s.Id) Bills,
         ISNULL(SUM(s.Total), 0) Total
  FROM Sales s
  WHERE ${SRANGE}
  GROUP BY DATEPART(hour, s.CreatedAt)
  ORDER BY [Hour] ASC
`)).recordset);

handle('reports:grnSummary', MA, async p => (await rng(p, pool.request()).query(`
  SELECT g.Id,
         g.GrnNo,
         CONVERT(VARCHAR(10), g.CreatedAt, 120) CreatedDate,
         g.Supplier,
         ISNULL(g.InvoiceRef, '—') InvoiceRef,
         COUNT(gi.Id) ItemTypes,
         ISNULL(SUM(gi.Qty), 0) TotalQty,
         g.TotalCost Total,
         g.ReceivedBy
  FROM GRNs g
  LEFT JOIN GRNItems gi ON gi.GrnId = g.Id
  WHERE ${GRANGE}
  GROUP BY g.Id, g.GrnNo, g.CreatedAt, g.Supplier, g.InvoiceRef, g.TotalCost, g.ReceivedBy
  ORDER BY g.Id DESC
`)).recordset);

handle('reports:grnItems', MA, async p => (await rng(p, pool.request()).query(`
  SELECT gi.ItemName Item,
         g.GrnNo,
         CONVERT(VARCHAR(10), g.CreatedAt, 120) CreatedDate,
         g.Supplier,
         ISNULL(gi.BatchNo, '—') BatchNo,
         ISNULL(gi.ExpiryDate, '—') ExpiryDate,
         gi.Qty,
         gi.UnitCost,
         gi.LineTotal Total
  FROM GRNItems gi
  JOIN GRNs g ON g.Id = gi.GrnId
  WHERE ${GRANGE}
  ORDER BY g.Id DESC, gi.Id ASC
`)).recordset);

handle('reports:suppliers', MA, async p => (await rng(p, pool.request()).query(`
  SELECT g.Supplier,
         COUNT(DISTINCT g.Id) GrnCount,
         ISNULL(SUM(gi.Qty), 0) TotalQty,
         ISNULL(SUM(g.TotalCost), 0) Total
  FROM GRNs g
  LEFT JOIN GRNItems gi ON gi.GrnId = g.Id
  WHERE ${GRANGE}
  GROUP BY g.Supplier
  ORDER BY Total DESC
`)).recordset);

handle('reports:stockValuation', MA, async () => (await pool.request().query(`
  SELECT Id,
         Name Item,
         Category,
         ISNULL(Barcode, '—') Barcode,
         Price,
         Stock Qty,
         CAST(Price * Stock AS DECIMAL(12,2)) Total,
         CASE 
           WHEN ISNULL(IsKOT, 0) = 1 THEN 'Made to Order (KOT)'
           WHEN Stock <= 0 THEN 'Out of Stock'
           WHEN Stock <= 5 THEN 'Low Stock'
           ELSE 'In Stock'
         END [Status]
  FROM Items
  WHERE Active = 1
  ORDER BY Stock ASC, Name ASC
`)).recordset);

handle('reports:lowStock', MA, async () => (await pool.request().query(`
  SELECT Id,
         Name Item,
         Category,
         ISNULL(Barcode, '—') Barcode,
         Price,
         Stock Qty,
         CAST(Price * Stock AS DECIMAL(12,2)) Total,
         CASE WHEN Stock <= 0 THEN 'Out of Stock' ELSE 'Low Stock' END [Status]
  FROM Items
  WHERE Active = 1 AND ISNULL(IsKOT, 0) = 0 AND Stock <= 5
  ORDER BY Stock ASC
`)).recordset);

handle('reports:expiring', MA, async () => (await pool.request().query(`
  SELECT gi.ItemName Item,
         g.Supplier,
         g.GrnNo,
         ISNULL(gi.BatchNo, '—') BatchNo,
         gi.ExpiryDate,
         gi.Qty,
         gi.UnitCost,
         gi.LineTotal Total,
         CONVERT(VARCHAR(10), g.CreatedAt, 120) ReceivedDate
  FROM GRNItems gi
  JOIN GRNs g ON g.Id = gi.GrnId
  WHERE gi.ExpiryDate IS NOT NULL AND LEN(LTRIM(RTRIM(gi.ExpiryDate))) > 0
  ORDER BY gi.ExpiryDate ASC
`)).recordset);

const RET_RANGE = 'sr.CreatedAt >= CAST(@f AS DATE) AND sr.CreatedAt < DATEADD(day,1,CAST(@t AS DATE))';

handle('reports:supplierReturns', MA, async p => (await rng(p, pool.request()).query(`
  SELECT sr.Id,
         sr.ReturnNo,
         CONVERT(VARCHAR(10), sr.CreatedAt, 120) CreatedDate,
         sr.Supplier,
         ISNULL(sr.GrnRef, '—') GrnRef,
         ISNULL(sr.Reason, 'General Return') Reason,
         COUNT(sri.Id) ItemTypes,
         ISNULL(SUM(sri.Qty), 0) TotalQty,
         sr.TotalAmount Total,
         sr.ReturnedBy
  FROM SupplierReturns sr
  LEFT JOIN SupplierReturnItems sri ON sri.ReturnId = sr.Id
  WHERE ${RET_RANGE}
  GROUP BY sr.Id, sr.ReturnNo, sr.CreatedAt, sr.Supplier, sr.GrnRef, sr.Reason, sr.TotalAmount, sr.ReturnedBy
  ORDER BY sr.Id DESC
`)).recordset);

handle('reports:supplierReturnItems', MA, async p => (await rng(p, pool.request()).query(`
  SELECT sri.ItemName Item,
         sr.ReturnNo,
         CONVERT(VARCHAR(10), sr.CreatedAt, 120) CreatedDate,
         sr.Supplier,
         ISNULL(sri.BatchNo, '—') BatchNo,
         ISNULL(sri.Reason, sr.Reason) Reason,
         sri.Qty,
         sri.UnitCost,
         sri.LineTotal Total,
         sri.Unit
  FROM SupplierReturnItems sri
  JOIN SupplierReturns sr ON sr.Id = sri.ReturnId
  WHERE ${RET_RANGE}
  ORDER BY sr.Id DESC, sri.Id ASC
`)).recordset);

const RELOAD_RANGE = 'mr.CreatedAt >= CAST(@f AS DATE) AND mr.CreatedAt < DATEADD(day,1,CAST(@t AS DATE))';

handle('reports:reloads', ALL, async p => (await rng(p, pool.request()).query(`
  SELECT CONVERT(VARCHAR(10), mr.CreatedAt, 120) [Date],
         mr.Provider,
         COUNT(mr.Id) TransactionsCount,
         ISNULL(SUM(mr.Amount), 0) TotalAmount,
         ROUND(ISNULL(SUM(mr.Amount), 0) * 0.04, 2) EstCommission
  FROM MobileReloads mr
  WHERE ${RELOAD_RANGE}
  GROUP BY CONVERT(VARCHAR(10), mr.CreatedAt, 120), mr.Provider
  ORDER BY [Date] DESC, mr.Provider ASC
`)).recordset);

handle('reports:reloadItems', ALL, async p => (await rng(p, pool.request()).query(`
  SELECT mr.ReloadNo,
         CONVERT(VARCHAR(16), mr.CreatedAt, 120) [DateTime],
         mr.Provider,
         mr.MobileNo,
         mr.ReloadType,
         ISNULL(mr.PackageDetails, '—') PackageDetails,
         mr.Amount,
         mr.CashierName Cashier,
         ISNULL(mr.InvoiceNo, '—') InvoiceNo,
         mr.PaymentMethod
  FROM MobileReloads mr
  WHERE ${RELOAD_RANGE}
  ORDER BY mr.Id DESC
`)).recordset);

/* ---------- Profit & Cost Analytics + Audit Trail Reports ---------- */
handle('reports:profitSummary', MA, async p => (await rng(p, pool.request()).query(`
  WITH DailySales AS (
    SELECT CAST(s.CreatedAt AS DATE) D,
           COUNT(DISTINCT s.Id) Bills,
           ISNULL(SUM(s.Total), 0) Revenue,
           ISNULL(SUM(s.Discount), 0) Discounts
    FROM Sales s
    WHERE ${SRANGE}
    GROUP BY CAST(s.CreatedAt AS DATE)
  ),
  DailyCogs AS (
    SELECT CAST(s.CreatedAt AS DATE) D,
           ISNULL(SUM(si.Qty * (CASE WHEN ISNULL(si.CostPrice, 0) > 0 THEN si.CostPrice ELSE ISNULL(i.CostPrice, 0) END)), 0) COGS
    FROM SaleItems si
    JOIN Sales s ON s.Id = si.SaleId
    LEFT JOIN Items i ON i.Id = si.ItemId
    WHERE ${SRANGE}
    GROUP BY CAST(s.CreatedAt AS DATE)
  ),
  DailyExpenses AS (
    SELECT CAST(pc.CreatedAt AS DATE) D,
           ISNULL(SUM(pc.Amount), 0) Expenses
    FROM PettyCash pc
    WHERE pc.Type = 'OUT' AND pc.CreatedAt >= CAST(@f AS DATE) AND pc.CreatedAt < DATEADD(day, 1, CAST(@t AS DATE))
    GROUP BY CAST(pc.CreatedAt AS DATE)
  )
  SELECT CONVERT(VARCHAR(10), ds.D, 120) [Date],
         ds.Bills,
         ds.Revenue,
         ISNULL(dc.COGS, 0) COGS,
         (ds.Revenue - ISNULL(dc.COGS, 0)) GrossProfit,
         ISNULL(de.Expenses, 0) Expenses,
         (ds.Revenue - ISNULL(dc.COGS, 0) - ISNULL(de.Expenses, 0)) NetProfit,
         CASE WHEN ds.Revenue > 0 THEN ROUND(((ds.Revenue - ISNULL(dc.COGS, 0)) / ds.Revenue) * 100, 1) ELSE 0 END MarginPct
  FROM DailySales ds
  LEFT JOIN DailyCogs dc ON dc.D = ds.D
  LEFT JOIN DailyExpenses de ON de.D = ds.D
  ORDER BY ds.D DESC
`)).recordset);

handle('reports:topProfitable', MA, async p => (await rng(p, pool.request()).query(`
  SELECT si.ItemName Item,
         ISNULL(i.Category, 'General') Category,
         SUM(si.Qty) QtySold,
         ISNULL(SUM(si.LineTotal), 0) Revenue,
         ISNULL(SUM(si.Qty * (CASE WHEN ISNULL(si.CostPrice, 0) > 0 THEN si.CostPrice ELSE ISNULL(i.CostPrice, 0) END)), 0) TotalCost,
         (ISNULL(SUM(si.LineTotal), 0) - ISNULL(SUM(si.Qty * (CASE WHEN ISNULL(si.CostPrice, 0) > 0 THEN si.CostPrice ELSE ISNULL(i.CostPrice, 0) END)), 0)) GrossProfit,
         CASE WHEN ISNULL(SUM(si.LineTotal), 0) > 0
              THEN ROUND(((ISNULL(SUM(si.LineTotal), 0) - ISNULL(SUM(si.Qty * (CASE WHEN ISNULL(si.CostPrice, 0) > 0 THEN si.CostPrice ELSE ISNULL(i.CostPrice, 0) END)), 0)) / SUM(si.LineTotal)) * 100, 1)
              ELSE 0 END MarginPct
  FROM SaleItems si
  JOIN Sales s ON s.Id = si.SaleId
  LEFT JOIN Items i ON i.Id = si.ItemId
  WHERE ${SRANGE}
  GROUP BY si.ItemName, i.Category
  ORDER BY GrossProfit DESC
`)).recordset);

handle('reports:auditLogs', MA, async p => (await rng(p, pool.request()).query(`
  SELECT Id,
         CONVERT(VARCHAR(19), CreatedAt, 120) [DateTime],
         UserName,
         ISNULL(UserRole, '—') UserRole,
         Action,
         ISNULL(Target, '—') Target,
         ISNULL(Details, '—') Details,
         ISNULL(ApprovedBy, '—') ApprovedBy,
         Severity
  FROM AuditLogs
  WHERE CreatedAt >= CAST(@f AS DATE) AND CreatedAt < DATEADD(day, 1, CAST(@t AS DATE))
  ORDER BY Id DESC
`)).recordset);

/* ---------- Dashboard & GRN ---------- */
handle('dashboard:overview', ALL, async () => {
  const q = () => pool.request();
  
  const todayRow = (await q().query(`
    SELECT COUNT(*) bills, ISNULL(SUM(Total), 0) total, ISNULL(SUM(Discount), 0) discount
    FROM Sales
    WHERE CreatedAt >= CAST(CAST(GETDATE() AS DATE) AS DATETIME2)
  `)).recordset[0];

  const monthRow = (await q().query(`
    SELECT COUNT(*) bills, ISNULL(SUM(Total), 0) total, ISNULL(SUM(Discount), 0) discount
    FROM Sales
    WHERE CreatedAt >= DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1)
  `)).recordset[0];

  const stockRow = (await q().query(`
    SELECT 
      COUNT(*) totalItems,
      SUM(CASE WHEN ISNULL(IsKOT, 0) = 0 AND Stock <= 5 THEN 1 ELSE 0 END) lowStockCount,
      ISNULL(SUM(Price * Stock), 0) totalValuation,
      ISNULL(SUM(Stock), 0) totalUnits
    FROM Items
    WHERE Active = 1
  `)).recordset[0];

  const lowStockItems = (await q().query(`
    SELECT TOP 8 Id, Name, Category, Price, Stock
    FROM Items
    WHERE Active = 1 AND ISNULL(IsKOT, 0) = 0 AND Stock <= 10
    ORDER BY Stock ASC, Name ASC
  `)).recordset;

  const recentSales = (await q().query(`
    SELECT TOP 10 s.Id, s.InvoiceNo, s.Total, s.Paid, s.Balance, ISNULL(s.PaymentMethod, 'Cash') PaymentMethod, s.Discount, s.CreatedAt, u.FullName Cashier
    FROM Sales s
    JOIN Users u ON u.Id = s.CashierId
    ORDER BY s.Id DESC
  `)).recordset;

  // 14-day exact daily sales trend for fully dynamic SVG curves
  const last14Days = (await q().query(`
    WITH Dates AS (
      SELECT CAST(DATEADD(day, -v.n, CAST(GETDATE() AS DATE)) AS DATE) [Date]
      FROM (VALUES (0),(1),(2),(3),(4),(5),(6),(7),(8),(9),(10),(11),(12),(13)) v(n)
    )
    SELECT 
      CONVERT(VARCHAR(10), d.[Date], 120) [Day],
      DATENAME(weekday, d.[Date]) [Weekday],
      COUNT(s.Id) Bills,
      ISNULL(SUM(s.Total), 0) Total,
      ISNULL(SUM(s.Discount), 0) Discount
    FROM Dates d
    LEFT JOIN Sales s ON CAST(s.CreatedAt AS DATE) = d.[Date]
    GROUP BY d.[Date]
    ORDER BY d.[Date] ASC
  `)).recordset;

  // Sales by Category (last 30 days)
  const categorySales = (await q().query(`
    SELECT i.Category, COUNT(DISTINCT s.Id) Bills, SUM(si.Qty) Qty, ISNULL(SUM(si.LineTotal), 0) Total
    FROM SaleItems si
    JOIN Items i ON i.Id = si.ItemId
    JOIN Sales s ON s.Id = si.SaleId
    WHERE s.CreatedAt >= DATEADD(day, -30, GETDATE())
    GROUP BY i.Category
    ORDER BY Total DESC
  `)).recordset;

  // Payment methods split (Cash vs Card)
  const paymentMethods = (await q().query(`
    SELECT ISNULL(PaymentMethod, 'Cash') Method, COUNT(*) Bills, ISNULL(SUM(Total), 0) Total
    FROM Sales
    WHERE CreatedAt >= DATEADD(day, -30, GETDATE())
    GROUP BY PaymentMethod
  `)).recordset;

  // Top 5 selling items (last 30 days)
  const topItems = (await q().query(`
    SELECT TOP 5 si.ItemName Name, SUM(si.Qty) Qty, SUM(si.LineTotal) Total
    FROM SaleItems si
    JOIN Sales s ON s.Id = si.SaleId
    WHERE s.CreatedAt >= DATEADD(day, -30, GETDATE())
    GROUP BY si.ItemName
    ORDER BY Total DESC
  `)).recordset;

  // Cashier sales summary
  const cashiers = (await q().query(`
    SELECT TOP 5 u.FullName Cashier, COUNT(s.Id) Bills, ISNULL(SUM(s.Total), 0) Total
    FROM Users u
    LEFT JOIN Sales s ON s.CashierId = u.Id AND s.CreatedAt >= DATEADD(day, -30, GETDATE())
    WHERE u.Active = 1
    GROUP BY u.FullName
    ORDER BY Total DESC
  `)).recordset;

  const totalBillsMonth = +monthRow.bills || 0;
  const totalSalesMonth = +monthRow.total || 0;
  const aov = totalBillsMonth > 0 ? r2(totalSalesMonth / totalBillsMonth) : 0;

  let profitStats = null;
  if (session.role === A || session.role === M) {
    const todayCogs = (await q().query(`
      SELECT ISNULL(SUM(si.Qty * (CASE WHEN ISNULL(si.CostPrice, 0) > 0 THEN si.CostPrice ELSE ISNULL(i.CostPrice, 0) END)), 0) cogs
      FROM SaleItems si
      JOIN Sales s ON s.Id = si.SaleId
      LEFT JOIN Items i ON i.Id = si.ItemId
      WHERE s.CreatedAt >= CAST(CAST(GETDATE() AS DATE) AS DATETIME2)
    `)).recordset[0]?.cogs || 0;

    const monthCogs = (await q().query(`
      SELECT ISNULL(SUM(si.Qty * (CASE WHEN ISNULL(si.CostPrice, 0) > 0 THEN si.CostPrice ELSE ISNULL(i.CostPrice, 0) END)), 0) cogs
      FROM SaleItems si
      JOIN Sales s ON s.Id = si.SaleId
      LEFT JOIN Items i ON i.Id = si.ItemId
      WHERE s.CreatedAt >= DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1)
    `)).recordset[0]?.cogs || 0;

    const monthExp = (await q().query(`
      SELECT ISNULL(SUM(Amount), 0) exp
      FROM PettyCash
      WHERE Type = 'OUT' AND CreatedAt >= DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1)
    `)).recordset[0]?.exp || 0;

    const tSales = +todayRow.total || 0;
    const tGp = r2(tSales - todayCogs);
    const mGp = r2(totalSalesMonth - monthCogs);
    const mNet = r2(mGp - monthExp);
    profitStats = {
      todayGrossProfit: tGp,
      todayMarginPct: tSales > 0 ? Math.round((tGp / tSales) * 1000) / 10 : 0,
      monthGrossProfit: mGp,
      monthExpenses: r2(monthExp),
      monthNetProfit: mNet,
      monthMarginPct: totalSalesMonth > 0 ? Math.round((mNet / totalSalesMonth) * 1000) / 10 : 0
    };
  }

  return {
    todaySales: r2(+todayRow.total || 0),
    todayBills: +todayRow.bills || 0,
    todayDiscount: r2(+todayRow.discount || 0),
    monthSales: r2(totalSalesMonth),
    monthBills: totalBillsMonth,
    monthDiscount: r2(+monthRow.discount || 0),
    aov,
    profitStats,
    totalItems: +stockRow.totalItems || 0,
    lowStockCount: +stockRow.lowStockCount || 0,
    totalValuation: r2(+stockRow.totalValuation || 0),
    totalUnits: +stockRow.totalUnits || 0,
    lowStockItems,
    recentSales,
    trendDays: last14Days,
    categorySales,
    paymentMethods,
    topItems,
    cashiers
  };
});

handle('grn:list', MA, async () => (await pool.request().query(`
  SELECT g.Id, g.GrnNo, g.Supplier, g.InvoiceRef, g.TotalCost, g.Notes, g.ReceivedBy, g.CreatedAt,
         COUNT(gi.Id) ItemCount, ISNULL(SUM(gi.Qty), 0) TotalQty
  FROM GRNs g
  LEFT JOIN GRNItems gi ON gi.GrnId = g.Id
  GROUP BY g.Id, g.GrnNo, g.Supplier, g.InvoiceRef, g.TotalCost, g.Notes, g.ReceivedBy, g.CreatedAt
  ORDER BY g.Id DESC
`)).recordset);

handle('grn:get', MA, async ({ id }) => {
  const grn = (await pool.request().input('id', sql.Int, id)
    .query('SELECT * FROM GRNs WHERE Id=@id')).recordset[0];
  if (!grn) throw new Error('GRN not found');
  const items = (await pool.request().input('id', sql.Int, id)
    .query('SELECT * FROM GRNItems WHERE GrnId=@id ORDER BY Id ASC')).recordset;
  return { grn, items };
});

handle('grn:create', MA, async ({ grnNo, supplier, invoiceRef, notes, items }) => {
  if (!supplier?.trim()) throw new Error('Supplier name is required');
  if (!Array.isArray(items) || !items.length) throw new Error('At least one item is required in GRN');
  
  let finalGrnNo = grnNo?.trim();
  if (!finalGrnNo) {
    const pad = n => String(n).padStart(2, '0');
    const d = new Date();
    finalGrnNo = `GRN-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    let totalCost = 0;
    const validated = [];
    for (const row of items) {
      const it = (await new sql.Request(tx).input('id', sql.Int, row.itemId)
        .query('SELECT Id, Name, Price, Unit, IsLoose FROM Items WHERE Id=@id AND Active=1')).recordset[0];
      if (!it) throw new Error(`Invalid item ID: ${row.itemId}`);
      const qty = Math.round((parseFloat(row.qty) || 0) * 1000) / 1000;
      const unitCost = Math.max(0, +row.unitCost || 0);
      if (!(qty > 0.0001)) throw new Error(`Invalid quantity for item ${it.Name}`);
      const lineTotal = r2(qty * unitCost);
      totalCost += lineTotal;
      validated.push({
        itemId: it.Id,
        itemName: it.Name,
        qty,
        unit: it.Unit || 'pcs',
        unitCost,
        sellingPrice: (+row.sellingPrice > 0) ? r2(+row.sellingPrice) : it.Price,
        lineTotal,
        batchNo: row.batchNo?.trim() || null,
        expiryDate: row.expiryDate?.trim() || null
      });
    }
    totalCost = r2(totalCost);

    const grnInsert = await new sql.Request(tx)
      .input('gn', sql.NVarChar, finalGrnNo)
      .input('sup', sql.NVarChar, supplier.trim())
      .input('ref', sql.NVarChar, invoiceRef?.trim() || null)
      .input('tc', sql.Decimal(12, 2), totalCost)
      .input('not', sql.NVarChar, notes?.trim() || null)
      .input('rec', sql.NVarChar, session.fullName || session.username)
      .query('INSERT INTO GRNs(GrnNo,Supplier,InvoiceRef,TotalCost,Notes,ReceivedBy) OUTPUT inserted.Id VALUES(@gn,@sup,@ref,@tc,@not,@rec)');
    
    const grnId = grnInsert.recordset[0].Id;

    for (const v of validated) {
      await new sql.Request(tx)
        .input('gid', sql.Int, grnId)
        .input('iid', sql.Int, v.itemId)
        .input('inm', sql.NVarChar, v.itemName)
        .input('q', sql.Decimal(12, 3), v.qty)
        .input('uc', sql.Decimal(12, 2), v.unitCost)
        .input('sp', sql.Decimal(12, 2), v.sellingPrice)
        .input('lt', sql.Decimal(12, 2), v.lineTotal)
        .input('bn', sql.NVarChar, v.batchNo)
        .input('ed', sql.NVarChar, v.expiryDate)
        .input('unit', sql.NVarChar, v.unit || 'pcs')
        .query('INSERT INTO GRNItems(GrnId,ItemId,ItemName,Qty,UnitCost,SellingPrice,LineTotal,BatchNo,ExpiryDate,Unit) VALUES(@gid,@iid,@inm,@q,@uc,@sp,@lt,@bn,@ed,@unit)');

      await new sql.Request(tx)
        .input('iid', sql.Int, v.itemId)
        .input('cp', sql.Decimal(12, 2), v.unitCost)
        .input('sp', sql.Decimal(12, 2), v.sellingPrice)
        .input('q', sql.Decimal(12, 3), v.qty)
        .input('bn', sql.NVarChar, v.batchNo || finalGrnNo)
        .input('ed', sql.NVarChar, v.expiryDate)
        .input('gid', sql.Int, grnId)
        .query('INSERT INTO ItemBatches(ItemId,BatchNo,CostPrice,SellingPrice,Qty,ExpiryDate,GrnId) VALUES(@iid,@bn,@cp,@sp,@q,@ed,@gid)');

      await new sql.Request(tx)
        .input('iid', sql.Int, v.itemId)
        .input('q', sql.Decimal(12, 3), v.qty)
        .input('cp', sql.Decimal(12, 2), v.unitCost)
        .input('sp', sql.Decimal(12, 2), v.sellingPrice)
        .query('UPDATE Items SET Stock = Stock + @q, CostPrice = @cp, Price = @sp WHERE Id=@iid');
    }

    await tx.commit();
    return { id: grnId, grnNo: finalGrnNo, totalCost, itemsCount: validated.length };
  } catch (err) {
    await tx.rollback().catch(() => {});
    throw err;
  }
});

/* ---------- Supplier Returns (Return to Vendor / Debit Notes) ---------- */
handle('supplierReturns:list', MA, async () => (await pool.request().query(`
  SELECT sr.Id, sr.ReturnNo, sr.Supplier, sr.GrnRef, sr.TotalAmount, sr.Reason, sr.ReturnedBy, sr.CreatedAt,
         COUNT(sri.Id) ItemCount, ISNULL(SUM(sri.Qty), 0) TotalQty
  FROM SupplierReturns sr
  LEFT JOIN SupplierReturnItems sri ON sri.ReturnId = sr.Id
  GROUP BY sr.Id, sr.ReturnNo, sr.Supplier, sr.GrnRef, sr.TotalAmount, sr.Reason, sr.ReturnedBy, sr.CreatedAt
  ORDER BY sr.Id DESC
`)).recordset);

handle('supplierReturns:get', MA, async ({ id }) => {
  const returnNote = (await pool.request().input('id', sql.Int, id)
    .query('SELECT * FROM SupplierReturns WHERE Id=@id')).recordset[0];
  if (!returnNote) throw new Error('Supplier Return not found');
  const items = (await pool.request().input('id', sql.Int, id)
    .query('SELECT * FROM SupplierReturnItems WHERE ReturnId=@id ORDER BY Id ASC')).recordset;
  return { returnNote, items };
});

handle('supplierReturns:suppliersList', MA, async () => {
  const res = (await pool.request().query(`
    SELECT DISTINCT Supplier FROM GRNs WHERE Supplier IS NOT NULL AND LEN(LTRIM(RTRIM(Supplier))) > 0
    UNION
    SELECT DISTINCT Supplier FROM SupplierReturns WHERE Supplier IS NOT NULL AND LEN(LTRIM(RTRIM(Supplier))) > 0
    ORDER BY Supplier ASC
  `)).recordset.map(r => r.Supplier);
  return res;
});

handle('supplierReturns:recentGrns', MA, async ({ supplier }) => {
  let q = 'SELECT TOP 20 Id, GrnNo, Supplier, InvoiceRef, TotalCost, CreatedAt FROM GRNs';
  const req = pool.request();
  if (supplier && supplier.trim()) {
    q += ' WHERE Supplier = @sup';
    req.input('sup', sql.NVarChar, supplier.trim());
  }
  q += ' ORDER BY Id DESC';
  return (await req.query(q)).recordset;
});

handle('supplierReturns:create', MA, async ({ returnNo, supplier, grnRef, reason, items }) => {
  if (!supplier?.trim()) throw new Error('Supplier name is required for return');
  if (!Array.isArray(items) || !items.length) throw new Error('At least one item is required for supplier return');

  let finalReturnNo = returnNo?.trim();
  if (!finalReturnNo) {
    const pad = n => String(n).padStart(2, '0');
    const d = new Date();
    finalReturnNo = `SRN-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    let totalAmount = 0;
    const validated = [];

    for (const row of items) {
      const it = (await new sql.Request(tx).input('id', sql.Int, row.itemId)
        .query('SELECT Id, Name, Stock, Price, Unit, IsLoose FROM Items WHERE Id=@id AND Active=1')).recordset[0];
      if (!it) throw new Error(`Invalid item ID: ${row.itemId}`);

      const qty = Math.round((parseFloat(row.qty) || 0) * 1000) / 1000;
      const unitCost = Math.max(0, +row.unitCost || 0);
      if (!(qty > 0.0001)) throw new Error(`Invalid return quantity for item ${it.Name}`);

      if (it.Stock < qty) {
        throw new Error(`Insufficient stock for "${it.Name}". Current stock is ${it.Stock} ${it.Unit || 'pcs'}, cannot return ${qty} ${it.Unit || 'pcs'}.`);
      }

      const lineTotal = r2(qty * unitCost);
      totalAmount += lineTotal;
      validated.push({
        itemId: it.Id,
        itemName: it.Name,
        qty,
        unit: it.Unit || 'pcs',
        unitCost,
        lineTotal,
        batchNo: row.batchNo?.trim() || null,
        reason: row.reason?.trim() || reason?.trim() || 'Supplier Return'
      });
    }

    totalAmount = r2(totalAmount);

    const retInsert = await new sql.Request(tx)
      .input('rn', sql.NVarChar, finalReturnNo)
      .input('sup', sql.NVarChar, supplier.trim())
      .input('gref', sql.NVarChar, grnRef?.trim() || null)
      .input('tot', sql.Decimal(12, 2), totalAmount)
      .input('rea', sql.NVarChar, reason?.trim() || 'Supplier Return')
      .input('by', sql.NVarChar, session.fullName || session.username)
      .query('INSERT INTO SupplierReturns(ReturnNo,Supplier,GrnRef,TotalAmount,Reason,ReturnedBy) OUTPUT inserted.Id VALUES(@rn,@sup,@gref,@tot,@rea,@by)');

    const returnId = retInsert.recordset[0].Id;

    for (const v of validated) {
      await new sql.Request(tx)
        .input('rid', sql.Int, returnId)
        .input('iid', sql.Int, v.itemId)
        .input('inm', sql.NVarChar, v.itemName)
        .input('q', sql.Decimal(12, 3), v.qty)
        .input('uc', sql.Decimal(12, 2), v.unitCost)
        .input('lt', sql.Decimal(12, 2), v.lineTotal)
        .input('bn', sql.NVarChar, v.batchNo)
        .input('rea', sql.NVarChar, v.reason)
        .input('unit', sql.NVarChar, v.unit || 'pcs')
        .query('INSERT INTO SupplierReturnItems(ReturnId,ItemId,ItemName,Qty,UnitCost,LineTotal,BatchNo,Reason,Unit) VALUES(@rid,@iid,@inm,@q,@uc,@lt,@bn,@rea,@unit)');

      // Deduct returned quantity from active stock
      await new sql.Request(tx)
        .input('iid', sql.Int, v.itemId)
        .input('q', sql.Decimal(12, 3), v.qty)
        .query('UPDATE Items SET Stock = Stock - @q WHERE Id=@iid');
    }

    await tx.commit();
    return { id: returnId, returnNo: finalReturnNo, totalAmount, itemsCount: validated.length };
  } catch (err) {
    await tx.rollback().catch(() => {});
    throw err;
  }
});

/* ---------- Mobile Reloads (Dialog, Mobitel, Airtel, Hutch) ---------- */
handle('reloads:list', ALL, async ({ from = null, to = null, provider = null, q = '' } = {}) => {
  let query = `SELECT mr.*, CONVERT(VARCHAR(16), mr.CreatedAt, 120) FormattedTime 
               FROM MobileReloads mr 
               WHERE 1=1 `;
  const req = pool.request();
  if (from) {
    req.input('from', sql.Date, from);
    query += ` AND CAST(mr.CreatedAt AS DATE) >= @from`;
  }
  if (to) {
    req.input('to', sql.Date, to);
    query += ` AND CAST(mr.CreatedAt AS DATE) <= @to`;
  }
  if (provider && provider !== 'All') {
    req.input('provider', sql.NVarChar, provider);
    query += ` AND mr.Provider = @provider`;
  }
  if (q && q.trim()) {
    req.input('q', sql.NVarChar, `%${q.trim()}%`);
    query += ` AND (mr.MobileNo LIKE @q OR mr.ReloadNo LIKE @q OR mr.InvoiceNo LIKE @q OR mr.CashierName LIKE @q)`;
  }
  query += ` ORDER BY mr.Id DESC`;
  const reloads = (await req.query(query)).recordset;

  // Compute live KPIs
  const totalAmount = reloads.reduce((s, r) => s + (+r.Amount || 0), 0);
  const totalCount = reloads.length;
  const dialogAmount = reloads.filter(r => r.Provider === 'Dialog').reduce((s, r) => s + (+r.Amount || 0), 0);
  const dialogCount = reloads.filter(r => r.Provider === 'Dialog').length;
  const mobitelAmount = reloads.filter(r => r.Provider === 'Mobitel').reduce((s, r) => s + (+r.Amount || 0), 0);
  const mobitelCount = reloads.filter(r => r.Provider === 'Mobitel').length;
  const airtelAmount = reloads.filter(r => r.Provider === 'Airtel').reduce((s, r) => s + (+r.Amount || 0), 0);
  const airtelCount = reloads.filter(r => r.Provider === 'Airtel').length;
  const hutchAmount = reloads.filter(r => r.Provider === 'Hutch').reduce((s, r) => s + (+r.Amount || 0), 0);
  const hutchCount = reloads.filter(r => r.Provider === 'Hutch').length;
  const estCommission = r2(totalAmount * 0.04);

  return {
    reloads,
    kpis: {
      totalAmount,
      totalCount,
      dialogAmount,
      dialogCount,
      mobitelAmount,
      mobitelCount,
      airtelAmount,
      airtelCount,
      hutchAmount,
      hutchCount,
      estCommission
    }
  };
});

handle('reloads:recent', ALL, async () => {
  return (await pool.request().query(`
    SELECT TOP 30 mr.*, CONVERT(VARCHAR(16), mr.CreatedAt, 120) FormattedTime 
    FROM MobileReloads mr 
    ORDER BY mr.Id DESC
  `)).recordset;
});

handle('reloads:create', ALL, async ({ provider, mobileNo, reloadType = 'Call Reload', packageDetails = '', amount, paymentMethod = 'Cash', notes = '', shiftId = null }) => {
  const prov = (provider || 'Dialog').trim();
  const mob = (mobileNo || '').trim().replace(/\s+/g, '');
  const amt = r2(+amount || 0);
  if (!mob) throw new Error('Mobile / Account number is required');
  if (!(amt > 0)) throw new Error('Reload amount must be greater than LKR 0.00');

  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    let reloadServiceId = null;
    const rItem = (await new sql.Request(tx).query("SELECT TOP 1 Id FROM Items WHERE Name = 'Mobile Reload Service'")).recordset[0];
    reloadServiceId = rItem ? rItem.Id : null;
    if (!reloadServiceId) {
      const insItem = (await new sql.Request(tx).query(`
        INSERT INTO Items(Name, Category, Price, Stock, Unit, IsLoose, Active)
        OUTPUT inserted.Id
        VALUES('Mobile Reload Service', 'Services', 0, 999999, 'reload', 0, 1)
      `)).recordset[0];
      reloadServiceId = insItem.Id;
    }

    const method = (paymentMethod || 'Cash').trim();
    const cashAmt = method === 'Cash' ? amt : 0;
    const cardAmt = method === 'Card' ? amt : 0;

    if (shiftId) {
      await new sql.Request(tx)
        .input('sid', sql.Int, shiftId)
        .input('cs', sql.Decimal(12, 2), cashAmt)
        .input('cd', sql.Decimal(12, 2), cardAmt)
        .query('UPDATE Shifts SET CashSales = CashSales + @cs, CardSales = CardSales + @cd WHERE Id=@sid');
    }

    const saleInsert = (await new sql.Request(tx)
      .input('c', sql.Int, session.id)
      .input('t', sql.Decimal(12, 2), amt)
      .input('p', sql.Decimal(12, 2), amt)
      .input('b', sql.Decimal(12, 2), 0)
      .input('m', sql.NVarChar, method)
      .input('ca', sql.Decimal(12, 2), cashAmt)
      .input('cda', sql.Decimal(12, 2), cardAmt)
      .input('sid', sql.Int, shiftId ? +shiftId : null)
      .query(`INSERT INTO Sales(CashierId,Total,Paid,Balance,PaymentMethod,Discount,CashAmount,CardAmount,ShiftId,Status)
              OUTPUT inserted.Id
              VALUES(@c,@t,@p,@b,@m,0,@ca,@cda,@sid,'Completed')`)).recordset[0];
    const saleId = saleInsert.Id;
    const invoiceNo = 'INV-R' + String(saleId).padStart(6, '0');
    await new sql.Request(tx).input('i', sql.NVarChar, invoiceNo).input('id', sql.Int, saleId).query('UPDATE Sales SET InvoiceNo=@i WHERE Id=@id');

    const itemName = `${prov} ${reloadType} - ${mob}${packageDetails ? ` (${packageDetails})` : ''}`;
    await new sql.Request(tx)
      .input('s', sql.Int, saleId)
      .input('i', sql.Int, reloadServiceId)
      .input('n', sql.NVarChar, itemName)
      .input('q', sql.Decimal(12, 3), 1)
      .input('u', sql.Decimal(12, 2), amt)
      .input('t', sql.Decimal(12, 2), amt)
      .query("INSERT INTO SaleItems(SaleId,ItemId,ItemName,Qty,UnitPrice,DiscountPct,LineTotal,Unit) VALUES(@s,@i,@n,@q,@u,0,@t,'reload')");

    const reloadNo = 'RLD-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const reloadInsert = (await new sql.Request(tx)
      .input('rno', sql.NVarChar, reloadNo)
      .input('p', sql.NVarChar, prov)
      .input('m', sql.NVarChar, mob)
      .input('t', sql.NVarChar, reloadType)
      .input('pkg', sql.NVarChar, packageDetails || null)
      .input('a', sql.Decimal(12, 2), amt)
      .input('sid', sql.Int, saleId)
      .input('inv', sql.NVarChar, invoiceNo)
      .input('cid', sql.Int, session.id)
      .input('cname', sql.NVarChar, session.fullName || session.username)
      .input('pm', sql.NVarChar, method)
      .input('shift', sql.Int, shiftId ? +shiftId : null)
      .input('notes', sql.NVarChar, notes || null)
      .query(`INSERT INTO MobileReloads(ReloadNo, Provider, MobileNo, ReloadType, PackageDetails, Amount, SaleId, InvoiceNo, CashierId, CashierName, PaymentMethod, ShiftId, Status, Notes)
              OUTPUT inserted.*
              VALUES(@rno, @p, @m, @t, @pkg, @a, @sid, @inv, @cid, @cname, @pm, @shift, 'Completed', @notes)`)).recordset[0];

    await tx.commit();
    if (isHighDiscount) {
      await logAudit({
        action: 'HIGH_DISCOUNT',
        target: invoiceNo,
        details: `Bill Disc: LKR ${discAmount.toFixed(2)} (${billDiscPct.toFixed(1)}%), Total: LKR ${total.toFixed(2)}`,
        approvedBy: highDiscApprovedBy || (session.role !== C ? session.fullName : null),
        severity: 'WARN'
      });
    }
    const st = await getSettings();
    return {
      success: true,
      reload: reloadInsert,
      invoiceNo,
      createdAt: new Date().toISOString(),
      cashier: session.fullName,
      lines: [{ id: reloadServiceId, name: itemName, price: amt, qty: 1, disc: 0, total: amt, unit: 'reload' }],
      subtotal: amt,
      discount: 0,
      total: amt,
      paid: amt,
      balance: 0,
      paymentMethod: method,
      shopSettings: st
    };
  } catch (err) {
    await tx.rollback().catch(() => {});
    throw err;
  }
});

/* ---------- Automated Database Backup Engine (Hourly / Single File Per Day) ---------- */
let backupTimer = null;
let lastBackupInfo = {
  timestamp: null,
  file: null,
  path: null,
  size: 0,
  records: 0,
  status: 'idle',
  error: null
};

function detectCloudFolders() {
  const os = require('os');
  const home = os.homedir();
  const detected = [];

  // 1. Windows drive letters for Google Drive Desktop
  if (process.platform === 'win32') {
    const letters = ['G', 'H', 'I', 'J', 'D', 'E', 'F'];
    for (const l of letters) {
      const p1 = `${l}:\\My Drive`;
      const p2 = `${l}:\\`;
      try {
        if (fs.existsSync(p1)) {
          detected.push({ name: `Google Drive (${l}:\\My Drive)`, path: p1, provider: 'Google Drive' });
        } else if (l === 'G' && fs.existsSync(p2)) {
          detected.push({ name: `Google Drive (${l}:\\)`, path: p2, provider: 'Google Drive' });
        }
      } catch {}
    }
  }

  // 2. Common User Profile paths
  const commonFolders = [
    { name: 'Google Drive', rel: 'Google Drive', provider: 'Google Drive' },
    { name: 'Google Drive (My Drive)', rel: path.join('Google Drive', 'My Drive'), provider: 'Google Drive' },
    { name: 'OneDrive', rel: 'OneDrive', provider: 'OneDrive' },
    { name: 'OneDrive - Personal', rel: 'OneDrive - Personal', provider: 'OneDrive' },
    { name: 'Dropbox', rel: 'Dropbox', provider: 'Dropbox' }
  ];

  for (const cf of commonFolders) {
    try {
      const full = path.join(home, cf.rel);
      if (fs.existsSync(full)) {
        if (!detected.some(d => d.path.toLowerCase() === full.toLowerCase())) {
          detected.push({ name: cf.name, path: full, provider: cf.provider });
        }
      }
    } catch {}
  }

  return detected;
}

async function uploadBackupToCloudWebhook(urlStr, filename, backupData) {
  if (!urlStr || !urlStr.startsWith('http')) {
    return { ok: false, error: 'Invalid Webhook URL' };
  }
  try {
    const payload = JSON.stringify({
      app: 'Kade POS',
      version: '2.0',
      filename,
      timestamp: new Date().toISOString(),
      records: backupData.totalRecords || 0,
      data: backupData
    });

    const res = await fetch(urlStr, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'KadePOS-CloudBackup/2.0'
      },
      body: payload,
      signal: AbortSignal.timeout(35000)
    });

    const resText = await res.text();
    let parsed = null;
    try { parsed = JSON.parse(resText); } catch {}

    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}: ${resText.slice(0, 150)}` };
    }
    return { ok: true, data: parsed || resText.slice(0, 200) };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function getBackupDirectory() {
  const s = await getSettings();
  let dir = (s.backupPath || '').trim();
  if (!dir) {
    dir = path.join(require('os').homedir(), 'KadePOS_Backups');
    try {
      await setSetting('backupPath', dir);
    } catch {}
  }
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

async function performHourlyBackup(isManual = false) {
  try {
    if (!pool || !pool.connected) return { ok: false, error: 'Database not connected' };
    const dir = await getBackupDirectory();
    const d = new Date();
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const filename = `kade_pos_backup_${dateStr}.bak`;
    const fullPath = path.join(dir, filename);

    const tables = [
      'Settings',
      'Users',
      'Categories',
      'Items',
      'ItemBatches',
      'Shifts',
      'PettyCash',
      'Customers',
      'CustomerPayments',
      'Sales',
      'SaleItems',
      'SaleReturns',
      'SaleReturnItems',
      'GRNs',
      'GRNItems',
      'SupplierReturns',
      'SupplierReturnItems',
      'MobileReloads',
      'Discounts',
      'AuditLogs',
      'Payments',
      'SubscriptionCodes'
    ];

    const backupData = {
      app: 'Kade POS Enterprise',
      version: '2.0',
      database: DB.database,
      backupDate: dateStr,
      generatedAt: d.toISOString(),
      updatedAtFormatted: d.toLocaleString('en-LK'),
      isManualTrigger: isManual,
      tables: {}
    };

    let totalRecords = 0;
    for (const t of tables) {
      try {
        const rows = (await pool.request().query(`SELECT * FROM [${t}]`)).recordset;
        backupData.tables[t] = rows;
        totalRecords += rows.length;
      } catch {
        backupData.tables[t] = [];
      }
    }
    backupData.totalRecords = totalRecords;

    // Overwrite the single file for the day!
    fs.writeFileSync(fullPath, JSON.stringify(backupData, null, 2), 'utf8');
    const stat = fs.statSync(fullPath);

    lastBackupInfo = {
      timestamp: d.toISOString(),
      file: filename,
      path: fullPath,
      size: stat.size,
      records: totalRecords,
      status: 'ok',
      error: null
    };

    // --- Offsite Google Drive & Cloud Mirroring Protection ---
    let cloudSyncRes = null;
    let cloudUploadRes = null;
    try {
      const s = await getSettings();

      // 1. Google Drive / Cloud Folder Mirroring
      if (s.cloudSyncEnabled === '1' && s.cloudSyncPath && s.cloudSyncPath.trim()) {
        const cloudDir = s.cloudSyncPath.trim();
        try {
          if (!fs.existsSync(cloudDir)) {
            fs.mkdirSync(cloudDir, { recursive: true });
          }
          const cloudDest = path.join(cloudDir, filename);
          fs.copyFileSync(fullPath, cloudDest);
          const cStat = fs.statSync(cloudDest);
          cloudSyncRes = {
            status: 'ok',
            timestamp: d.toISOString(),
            path: cloudDest,
            size: cStat.size,
            error: null
          };
        } catch (cErr) {
          cloudSyncRes = {
            status: 'error',
            timestamp: d.toISOString(),
            path: cloudDir,
            size: 0,
            error: cErr.message
          };
        }
        try {
          await setSetting('lastCloudSyncInfo', JSON.stringify(cloudSyncRes));
        } catch {}
      }

      // 2. Direct Google Drive Webhook Upload
      if (s.cloudWebhookEnabled === '1' && s.cloudWebhookUrl && s.cloudWebhookUrl.trim()) {
        try {
          const wRes = await uploadBackupToCloudWebhook(s.cloudWebhookUrl.trim(), filename, backupData);
          cloudUploadRes = {
            status: wRes.ok ? 'ok' : 'error',
            timestamp: d.toISOString(),
            error: wRes.ok ? null : wRes.error,
            response: wRes.data
          };
        } catch (wErr) {
          cloudUploadRes = {
            status: 'error',
            timestamp: d.toISOString(),
            error: wErr.message
          };
        }
        try {
          await setSetting('lastCloudUploadInfo', JSON.stringify(cloudUploadRes));
        } catch {}
      }
    } catch {}

    return {
      ok: true,
      file: filename,
      path: fullPath,
      size: stat.size,
      records: totalRecords,
      time: d.toISOString(),
      cloudSync: cloudSyncRes,
      cloudWebhook: cloudUploadRes
    };
  } catch (err) {
    lastBackupInfo.status = 'error';
    lastBackupInfo.error = err.message;
    return { ok: false, error: err.message };
  }
}

function initBackupScheduler() {
  clearInterval(backupTimer);
  // Perform an initial backup 4 seconds after launch to ensure today's file exists
  setTimeout(() => { performHourlyBackup().catch(() => {}); }, 4000);
  // Repeat every 1 hour (3600000 ms) to keep updating the same file for today
  backupTimer = setInterval(() => {
    performHourlyBackup().catch(() => {});
  }, 60 * 60 * 1000);
}

handle('backup:getStatus', ALL, async () => {
  const dir = await getBackupDirectory();
  const d = new Date();
  const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const todayFile = `kade_pos_backup_${dateStr}.bak`;
  const todayPath = path.join(dir, todayFile);
  let todayExists = false;
  let todaySize = 0;
  let todayModified = null;

  if (fs.existsSync(todayPath)) {
    todayExists = true;
    try {
      const stat = fs.statSync(todayPath);
      todaySize = stat.size;
      todayModified = stat.mtime.toISOString();
    } catch {}
  }

  // Cloud configuration & status
  const s = await getSettings();
  const cloudSyncEnabled = s.cloudSyncEnabled === '1';
  const cloudSyncPath = (s.cloudSyncPath || '').trim();
  let cloudSyncFolderExists = false;
  let cloudTodayFileExists = false;
  let cloudTodayFileSize = 0;
  let cloudTodayModified = null;

  if (cloudSyncPath) {
    try {
      if (fs.existsSync(cloudSyncPath)) {
        cloudSyncFolderExists = true;
        const cTodayPath = path.join(cloudSyncPath, todayFile);
        if (fs.existsSync(cTodayPath)) {
          cloudTodayFileExists = true;
          const cStat = fs.statSync(cTodayPath);
          cloudTodayFileSize = cStat.size;
          cloudTodayModified = cStat.mtime.toISOString();
        }
      }
    } catch {}
  }

  let history = [];
  try {
    const files = fs.readdirSync(dir);
    history = files
      .filter(f => f.startsWith('kade_pos_backup_') && (f.endsWith('.bak') || f.endsWith('.json')))
      .map(f => {
        try {
          const s = fs.statSync(path.join(dir, f));
          let inCloud = false;
          if (cloudSyncFolderExists) {
            inCloud = fs.existsSync(path.join(cloudSyncPath, f));
          }
          return {
            filename: f,
            path: path.join(dir, f),
            size: s.size,
            modifiedAt: s.mtime.toISOString(),
            isToday: f === todayFile,
            inCloud
          };
        } catch { return null; }
      })
      .filter(Boolean)
      .sort((a, b) => new Date(b.modifiedAt) - new Date(a.modifiedAt));
  } catch {}

  let lastCloudSync = null;
  try {
    if (s.lastCloudSyncInfo) lastCloudSync = JSON.parse(s.lastCloudSyncInfo);
  } catch {}

  const cloudWebhookEnabled = s.cloudWebhookEnabled === '1';
  const cloudWebhookUrl = (s.cloudWebhookUrl || '').trim();
  let lastCloudUpload = null;
  try {
    if (s.lastCloudUploadInfo) lastCloudUpload = JSON.parse(s.lastCloudUploadInfo);
  } catch {}

  const detectedCloudPaths = detectCloudFolders();

  return {
    backupPath: dir,
    lastBackup: lastBackupInfo,
    todayFile,
    todayExists,
    todaySize,
    todayModified,
    history,
    cloud: {
      syncEnabled: cloudSyncEnabled,
      syncPath: cloudSyncPath,
      folderExists: cloudSyncFolderExists,
      todayFileExists: cloudTodayFileExists,
      todayFileSize: cloudTodayFileSize,
      todayModified: cloudTodayModified,
      lastSync: lastCloudSync,
      webhookEnabled: cloudWebhookEnabled,
      webhookUrl: cloudWebhookUrl,
      lastUpload: lastCloudUpload,
      detectedPaths: detectedCloudPaths
    }
  };
});

handle('backup:selectPath', ADMIN, async () => {
  const win = BrowserWindow.getFocusedWindow();
  const res = await dialog.showOpenDialog(win, {
    title: 'Select Database Backup Directory',
    properties: ['openDirectory', 'createDirectory']
  });
  if (res.canceled || !res.filePaths || !res.filePaths.length) {
    return { canceled: true };
  }
  const chosenPath = res.filePaths[0];
  await setSetting('backupPath', chosenPath);
  const backupRes = await performHourlyBackup(true);
  return { canceled: false, path: chosenPath, backup: backupRes };
});

handle('backup:setPath', ADMIN, async ({ path: newPath }) => {
  if (!newPath || !newPath.trim()) throw new Error('Path cannot be empty');
  const cleanPath = newPath.trim();
  if (!fs.existsSync(cleanPath)) {
    fs.mkdirSync(cleanPath, { recursive: true });
  }
  await setSetting('backupPath', cleanPath);
  const backupRes = await performHourlyBackup(true);
  return { path: cleanPath, backup: backupRes };
});

handle('backup:selectCloudPath', ADMIN, async () => {
  const win = BrowserWindow.getFocusedWindow();
  const res = await dialog.showOpenDialog(win, {
    title: 'Select Google Drive or Cloud Mirror Folder',
    properties: ['openDirectory', 'createDirectory']
  });
  if (res.canceled || !res.filePaths || !res.filePaths.length) {
    return { canceled: true };
  }
  const chosenPath = res.filePaths[0];
  await setSetting('cloudSyncPath', chosenPath);
  await setSetting('cloudSyncEnabled', '1');
  const backupRes = await performHourlyBackup(true);
  return { canceled: false, path: chosenPath, backup: backupRes };
});

handle('backup:setCloudSync', ADMIN, async ({ enabled, path: newPath }) => {
  const isEnabled = enabled ? '1' : '0';
  await setSetting('cloudSyncEnabled', isEnabled);
  if (newPath !== undefined) {
    const cleanPath = (newPath || '').trim();
    if (cleanPath && !fs.existsSync(cleanPath)) {
      try { fs.mkdirSync(cleanPath, { recursive: true }); } catch {}
    }
    await setSetting('cloudSyncPath', cleanPath);
  }
  let backupRes = null;
  if (isEnabled === '1') {
    backupRes = await performHourlyBackup(true);
  }
  return { ok: true, enabled: isEnabled === '1', backup: backupRes };
});

handle('backup:openCloudFolder', ALL, async () => {
  const s = await getSettings();
  const dir = (s.cloudSyncPath || '').trim();
  if (!dir || !fs.existsSync(dir)) {
    throw new Error('Cloud sync folder is not configured or does not exist');
  }
  await shell.openPath(dir);
  return true;
});

handle('backup:detectCloudPaths', ALL, async () => {
  return detectCloudFolders();
});

handle('backup:setCloudWebhook', ADMIN, async ({ enabled, url }) => {
  const isEnabled = enabled ? '1' : '0';
  await setSetting('cloudWebhookEnabled', isEnabled);
  if (url !== undefined) {
    await setSetting('cloudWebhookUrl', (url || '').trim());
  }
  return { ok: true, enabled: isEnabled === '1' };
});

handle('backup:testCloudWebhook', ADMIN, async ({ url }) => {
  const targetUrl = (url || '').trim();
  if (!targetUrl) throw new Error('Please enter a Webhook URL first');
  const testPayload = {
    test: true,
    source: 'Kade POS Offsite Backup Test',
    timestamp: new Date().toISOString(),
    message: 'Connection verified successfully! Your POS database can now safely backup to Google Drive / Cloud.'
  };
  const res = await uploadBackupToCloudWebhook(targetUrl, 'kade_pos_test_connection.json', testPayload);
  if (!res.ok) throw new Error(res.error || 'Connection failed');
  return res;
});

handle('backup:runNow', ALL, async () => {
  const res = await performHourlyBackup(true);
  if (!res.ok) throw new Error(res.error || 'Backup failed');
  return res;
});

handle('backup:openFolder', ALL, async () => {
  const dir = await getBackupDirectory();
  await shell.openPath(dir);
  return true;
});

handle('backup:restore', ADMIN, async ({ filePath }) => {
  let targetFile = filePath;
  if (!targetFile) {
    const win = BrowserWindow.getFocusedWindow();
    const res = await dialog.showOpenDialog(win, {
      title: 'Select Backup File to Restore',
      filters: [{ name: 'Kade POS Backup (*.bak, *.json)', extensions: ['bak', 'json'] }],
      properties: ['openFile']
    });
    if (res.canceled || !res.filePaths || !res.filePaths.length) return { canceled: true };
    targetFile = res.filePaths[0];
  }

  if (!fs.existsSync(targetFile)) throw new Error('Backup file not found');
  const raw = fs.readFileSync(targetFile, 'utf8');
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('Invalid backup file. The selected file is not a valid Kade POS backup.');
  }
  if (!data.tables) throw new Error('Backup file is missing database table structures.');

  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    const clearOrder = ['MobileReloads', 'AuditLogs', 'Discounts', 'SupplierReturnItems', 'SupplierReturns', 'SaleReturnItems', 'SaleReturns', 'SaleItems', 'Sales', 'CustomerPayments', 'Customers', 'PettyCash', 'Shifts', 'GRNItems', 'GRNs', 'ItemBatches', 'Items', 'Categories', 'Payments', 'SubscriptionCodes', 'Settings', 'Users'];
    for (const t of clearOrder) {
      if (data.tables[t]) {
        await new sql.Request(tx).query(`DELETE FROM [${t}]`);
      }
    }

    const restoreOrder = ['Users', 'Settings', 'Categories', 'Items', 'ItemBatches', 'Discounts', 'AuditLogs', 'Shifts', 'PettyCash', 'Customers', 'CustomerPayments', 'Sales', 'SaleItems', 'MobileReloads', 'SaleReturns', 'SaleReturnItems', 'GRNs', 'GRNItems', 'SupplierReturns', 'SupplierReturnItems', 'Payments', 'SubscriptionCodes'];
    let count = 0;
    for (const t of restoreOrder) {
      const rows = data.tables[t] || [];
      if (!rows.length) continue;
      const hasId = ['Users', 'Categories', 'Items', 'ItemBatches', 'Discounts', 'AuditLogs', 'Shifts', 'PettyCash', 'Customers', 'CustomerPayments', 'Sales', 'SaleItems', 'MobileReloads', 'SaleReturns', 'SaleReturnItems', 'GRNs', 'GRNItems', 'SupplierReturns', 'SupplierReturnItems', 'Payments'].includes(t);
      if (hasId) await new sql.Request(tx).query(`SET IDENTITY_INSERT [${t}] ON`);
      for (const row of rows) {
        const cols = Object.keys(row);
        const rq = new sql.Request(tx);
        cols.forEach((col, i) => rq.input(`p${i}`, row[col]));
        const colList = cols.map(c => `[${c}]`).join(',');
        const paramList = cols.map((_, i) => `@p${i}`).join(',');
        await rq.query(`INSERT INTO [${t}](${colList}) VALUES(${paramList})`);
        count++;
      }
      if (hasId) await new sql.Request(tx).query(`SET IDENTITY_INSERT [${t}] OFF`);
    }

    await tx.commit();
    return { ok: true, file: path.basename(targetFile), totalRecordsRestored: count };
  } catch (err) {
    await tx.rollback();
    throw new Error(`Database restore failed: ${err.message}`);
  }
});

/* ---------- Window ---------- */
function createWindow() {
  const w = new BrowserWindow({
    width: 1366, height: 820, minWidth: 1100, minHeight: 680, title: 'Kade POS',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  w.setMenuBarVisibility(false);
  w.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}
app.whenReady().then(async () => {
  try {
    await initDb();
    createWindow();
    initBackupScheduler();
    initShiftMidnightScheduler();
  }
  catch (e) { dialog.showErrorBox('Database error', `Cannot connect to SQL Server:\n${e.message}`); app.quit(); }
});
app.on('window-all-closed', () => app.quit());
