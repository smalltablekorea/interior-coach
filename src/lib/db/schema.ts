import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  bigint,
  real,
  jsonb,
  uuid,
  date,
  unique,
  serial,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ─── 업체 정보 (레거시) ───

export const companies = pgTable("companies", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  ceoName: text("ceo_name"),
  businessNumber: text("business_number").unique(),
  phone: text("phone"),
  address: text("address"),
  plan: text("plan").notNull().default("free"), // free | starter | pro
  planExpiresAt: timestamp("plan_expires_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
});

// ─── 워크스페이스 (멀티테넌트) ───

export const workspaces = pgTable("workspaces", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  businessType: text("business_type").default("residential"), // residential, commercial, both
  businessNumber: text("business_number"),
  ownerId: text("owner_id").notNull(),
  inviteCode: text("invite_code").unique(),
  inviteExpiresAt: timestamp("invite_expires_at"),
  plan: text("plan").notNull().default("free"), // free, starter, pro
  maxMembers: integer("max_members").notNull().default(5),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Better Auth 테이블 ───

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  phone: text("phone"),
  companyId: uuid("company_id").references(() => companies.id),
  role: text("role").default("owner"), // owner | manager | worker
  activeWorkspaceId: uuid("active_workspace_id"), // 현재 활성 워크스페이스
  // i18n — 로그인 사용자 언어 선호. SUPPORTED_LOCALES 값만 허용 (앱 레벨 검증).
  preferredLocale: text("preferred_locale").notNull().default("ko"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── 워크스페이스 멤버/권한/초대 ───

export const workspaceMembers = pgTable("workspace_members", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  role: text("role").notNull().default("member"), // owner, admin, manager, member, viewer
  joinedAt: timestamp("joined_at").notNull().defaultNow(),
}, (table) => [
  unique("workspace_members_workspace_user_idx").on(table.workspaceId, table.userId),
]);

export const workspacePermissions = pgTable("workspace_permissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  memberId: uuid("member_id")
    .notNull()
    .references(() => workspaceMembers.id, { onDelete: "cascade" }),
  category: text("category").notNull(), // site_management, estimates, marketing, accounting, customers, settings
  accessLevel: text("access_level").notNull().default("none"), // none, read, write, admin
}, (table) => [
  unique("workspace_permissions_member_category_idx").on(table.memberId, table.category),
]);

export const workspaceInvitations = pgTable("workspace_invitations", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: text("role").notNull().default("member"), // admin, manager, member, viewer
  invitedBy: text("invited_by")
    .notNull()
    .references(() => user.id),
  status: text("status").notNull().default("pending"), // pending, accepted, expired, revoked
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 고객 관리 ───

export const customers = pgTable("customers", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  name: text("name").notNull(),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  memo: text("memo"),
  status: text("status").default("상담중"), // 상담중, 계약완료, 시공중, 시공완료, A/S, VIP
  referredBy: uuid("referred_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
});

/**
 * 고객 진행상태 변경 이력 — 상담 이력 타임라인.
 *  - PUT /api/customers/[id] 가 status 를 바꿀 때 자동 INSERT
 *  - POST /api/customers/[id]/history 로 사용자가 메모만 남길 수도 있음
 *    (이 경우 fromStatus == toStatus 인 행으로 표시)
 *  - fromStatus null = 최초 등록 항목
 */
export const customerStatusHistory = pgTable("customer_status_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "cascade" }),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  changedBy: text("changed_by").references(() => user.id),
  note: text("note"),
  changedAt: timestamp("changed_at").notNull().defaultNow(),
});

// ─── 현장 관리 ───

export const sites = pgTable("sites", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  customerId: uuid("customer_id").references(() => customers.id),
  name: text("name").notNull(),
  address: text("address"),
  buildingType: text("building_type"), // 아파트, 빌라, 오피스텔, 상가, 주택
  areaPyeong: real("area_pyeong"),
  status: text("status").notNull().default("상담중"), // 상담중, 견적중, 계약완료, 시공중, 시공완료, A/S
  startDate: date("start_date"),
  endDate: date("end_date"),
  progress: integer("progress").default(0), // 0~100 전체 공정 진행률
  budget: bigint("budget", { mode: "number" }).default(0), // 예산 총액 (원)
  spent: bigint("spent", { mode: "number" }).default(0), // 지출 누적 (원)
  trades: jsonb("trades"), // string[] 투입 공종 ID 목록
  scope: text("scope"), // 공사범위 — 예: 전체 / 부분 / 부분-주방 등
  weekendWork: boolean("weekend_work").notNull().default(false), // 토·일 작업 포함 여부
  memo: text("memo"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
});

// ─── 견적 관리 ───

export const estimates = pgTable("estimates", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  siteId: uuid("site_id").references(() => sites.id),
  // 견적을 현장 없이도 고객 단위로 작성할 수 있도록 직접 FK. nullable.
  customerId: uuid("customer_id").references(() => customers.id),
  version: integer("version").notNull().default(1),
  totalAmount: integer("total_amount").default(0),
  profitRate: real("profit_rate").default(0),
  overheadRate: real("overhead_rate").default(0),
  vatEnabled: boolean("vat_enabled").default(true),
  status: text("status").notNull().default("작성중"), // 작성중, 발송, 승인, 거절
  memo: text("memo"),
  metadata: jsonb("metadata"), // 빌더 추가 데이터 (gradeKey, companyInfo 등)
  shareToken: text("share_token").unique(), // 고객 공유용 토큰
  shareExpiresAt: timestamp("share_expires_at"), // 공유 링크 만료일
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
});

export const estimateItems = pgTable("estimate_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  estimateId: uuid("estimate_id")
    .notNull()
    .references(() => estimates.id, { onDelete: "cascade" }),
  category: text("category").notNull(), // 공종명
  itemName: text("item_name").notNull(),
  unit: text("unit"), // 식, m², 개, m
  quantity: real("quantity").default(1),
  unitPrice: integer("unit_price").default(0),
  amount: integer("amount").default(0),
  sortOrder: integer("sort_order").default(0),
  memo: text("memo"),
});

// ─── 견적 변경 이력 (Audit Log) ───

export const estimateHistory = pgTable("estimate_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  estimateId: uuid("estimate_id")
    .notNull()
    .references(() => estimates.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  action: text("action").notNull(), // created, updated, status_changed, items_updated, shared, duplicated
  changes: jsonb("changes"), // { field: { old, new } } 형태
  snapshot: jsonb("snapshot"), // 변경 시점 전체 스냅샷 (선택적)
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 견적 템플릿 ───

export const estimateTemplates = pgTable("estimate_templates", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  name: text("name").notNull(),
  description: text("description"),
  buildingType: text("building_type"), // 아파트, 빌라 등
  areaPyeong: real("area_pyeong"),
  gradeKey: text("grade_key"),
  items: jsonb("items").notNull(), // estimateItem[] 형태
  metadata: jsonb("metadata"), // profitRate, overheadRate, vatEnabled 등
  usageCount: integer("usage_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
});

// ─── 계약 관리 ───

export const contracts = pgTable("contracts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  siteId: uuid("site_id").references(() => sites.id),
  estimateId: uuid("estimate_id").references(() => estimates.id),
  contractAmount: integer("contract_amount").notNull(),
  contractDate: date("contract_date"),
  memo: text("memo"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
});

export const contractPayments = pgTable("contract_payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  contractId: uuid("contract_id")
    .notNull()
    .references(() => contracts.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // 계약금, 중도금, 잔금
  amount: integer("amount").notNull(),
  dueDate: date("due_date"),
  paidDate: date("paid_date"),
  status: text("status").notNull().default("미수"), // 미수, 완납
  memo: text("memo"),
});

// 폼에서 받은 2~6개 분할 항목을 그대로 저장. (계약금/중도금/잔금 고정 형식이 아닌 자유 분할표)
// 비율은 amount/contract.contractAmount 로 화면에서 계산해 보여줌.
export const paymentSplits = pgTable("payment_splits", {
  id: uuid("id").defaultRandom().primaryKey(),
  contractId: uuid("contract_id")
    .notNull()
    .references(() => contracts.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull(),
  itemName: text("item_name").notNull(),
  amount: integer("amount").notNull(),
  status: text("status").notNull().default("예정"), // 예정, 청구, 완납
  scheduledDate: date("scheduled_date"),
  paidDate: date("paid_date"),
  memo: text("memo"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// 현장 단위 캘린더 일정. constructionPhases 는 진행률/상태 트래킹용이고,
// site_schedules 는 캘린더 표시·알림용 시간 항목으로 별도로 둠.
export const siteSchedules = pgTable("site_schedules", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  siteId: uuid("site_id")
    .notNull()
    .references(() => sites.id, { onDelete: "cascade" }),
  trade: text("trade").notNull(),
  taskName: text("task_name"),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  memo: text("memo"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
});

// ─── 시공 공정 관리 ───

export const constructionPhases = pgTable("construction_phases", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  siteId: uuid("site_id")
    .notNull()
    .references(() => sites.id),
  category: text("category").notNull(), // 공종명
  taskName: text("task_name"), // 작업명 — 공종 1개당 작업 N개를 행 단위로 분해
  plannedStart: date("planned_start"),
  plannedEnd: date("planned_end"),
  actualStart: date("actual_start"),
  actualEnd: date("actual_end"),
  progress: integer("progress").notNull().default(0), // 0~100
  status: text("status").notNull().default("대기"), // 대기, 진행중, 완료, 보류
  sortOrder: integer("sort_order").default(0),
  memo: text("memo"),
});

// ─── 작업자 관리 ───

export const workers = pgTable("workers", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  name: text("name").notNull(),
  phone: text("phone"),
  trade: text("trade").notNull(), // 직종 (목수, 전기, 설비 등)
  dailyWage: integer("daily_wage"),
  memo: text("memo"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
});

export const phaseWorkers = pgTable("phase_workers", {
  id: uuid("id").defaultRandom().primaryKey(),
  phaseId: uuid("phase_id")
    .notNull()
    .references(() => constructionPhases.id, { onDelete: "cascade" }),
  workerId: uuid("worker_id")
    .notNull()
    .references(() => workers.id),
  assignedDate: date("assigned_date").notNull(),
  dailyWage: integer("daily_wage"),
  memo: text("memo"),
});

// ─── 자재/재고 관리 ───

export const materials = pgTable("materials", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  name: text("name").notNull(),
  // i18n — 영어값. 없으면 pickLocale 헬퍼가 name 으로 폴백.
  nameEn: text("name_en"),
  category: text("category"), // 분류
  categoryEn: text("category_en"),
  brand: text("brand"), // 브랜드 (고유명사 — 번역 대상 제외)
  grade: text("grade"), // 등급: 일반, 중급, 고급 (코드 매핑으로 처리)
  unit: text("unit"), // 개, 박스, m², 롤 (코드 매핑으로 처리)
  unitPrice: integer("unit_price"),
  supplier: text("supplier"), // 고유명사 — 번역 대상 제외
  memo: text("memo"),         // 자유 입력 — 번역 대상 제외
  isStandard: boolean("is_standard").notNull().default(false), // 표준 자재 여부
  createdAt: timestamp("created_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
});

export const materialOrders = pgTable("material_orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  siteId: uuid("site_id").references(() => sites.id),
  materialId: uuid("material_id").references(() => materials.id),
  materialName: text("material_name").notNull(),
  quantity: real("quantity").notNull(),
  unitPrice: integer("unit_price").default(0),
  totalAmount: integer("total_amount").default(0),
  orderedDate: date("ordered_date"),
  deliveryDate: date("delivery_date"),
  status: text("status").notNull().default("발주"), // 발주, 배송중, 입고, 취소
  memo: text("memo"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// --- 지출 관리 ---
export const expenses = pgTable("expenses", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  siteId: uuid("site_id").references(() => sites.id),
  category: text("category").notNull(), // 자재비, 인건비, 운반비, 장비비, 기타
  description: text("description"),
  amount: integer("amount").notNull().default(0),
  date: date("date"),
  paymentMethod: text("payment_method"), // 카드, 계좌이체, 현금
  vendor: text("vendor"),
  receiptUrl: text("receipt_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
});

export const inventory = pgTable("inventory", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  materialId: uuid("material_id")
    .notNull()
    .references(() => materials.id),
  currentStock: real("current_stock").notNull().default(0),
  location: text("location"),
  lastUpdated: timestamp("last_updated").notNull().defaultNow(),
});

// ─── 시공 사진 ───

export const sitePhotos = pgTable("site_photos", {
  id: uuid("id").defaultRandom().primaryKey(),
  siteId: uuid("site_id")
    .notNull()
    .references(() => sites.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  url: text("url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  date: date("date").notNull(),
  category: text("category"),
  phase: text("phase").default("during"), // before, during, after
  caption: text("caption"),
  uploadedBy: text("uploaded_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const photoComments = pgTable("photo_comments", {
  id: uuid("id").defaultRandom().primaryKey(),
  photoId: uuid("photo_id")
    .notNull()
    .references(() => sitePhotos.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => user.id),
  authorName: text("author_name").notNull(),
  text: text("text").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 소통 기록 ───

export const communicationLogs = pgTable("communication_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  date: date("date").notNull(),
  type: text("type").notNull(), // 전화, 문자, 방문, 카톡
  content: text("content"),
  staffName: text("staff_name"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 고객 포탈 토큰 ───

export const customerPortalTokens = pgTable("customer_portal_tokens", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 세무/회계 ───

export const taxRevenue = pgTable("tax_revenue", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  siteId: uuid("site_id").references(() => sites.id),
  customerId: uuid("customer_id").references(() => customers.id),
  date: date("date").notNull(),
  type: text("type").notNull().default("construction"),
  description: text("description"),
  supplyAmount: integer("supply_amount").notNull(),
  vatAmount: integer("vat_amount").default(0),
  totalAmount: integer("total_amount").notNull(),
  paymentMethod: text("payment_method"),
  isCollected: boolean("is_collected").default(false),
  collectedAt: date("collected_at"),
  memo: text("memo"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const taxExpenses = pgTable("tax_expenses", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  siteId: uuid("site_id").references(() => sites.id),
  vendorId: uuid("vendor_id"),
  date: date("date").notNull(),
  category: text("category").notNull(),
  subcategory: text("subcategory"),
  description: text("description"),
  supplyAmount: integer("supply_amount").notNull(),
  vatAmount: integer("vat_amount").default(0),
  totalAmount: integer("total_amount").notNull(),
  paymentMethod: text("payment_method"),
  receiptUrl: text("receipt_url"),
  isDeductible: boolean("is_deductible").default(true),
  deductionNote: text("deduction_note"),
  isVerified: boolean("is_verified").default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const taxVendors = pgTable("tax_vendors", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  name: text("name").notNull(),
  businessNumber: text("business_number"),
  representative: text("representative"),
  businessType: text("business_type"),
  businessItem: text("business_item"),
  address: text("address"),
  contactName: text("contact_name"),
  contactPhone: text("contact_phone"),
  contactEmail: text("contact_email"),
  bankName: text("bank_name"),
  bankAccount: text("bank_account"),
  isFavorite: boolean("is_favorite").default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const taxInvoices = pgTable("tax_invoices", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  direction: text("direction").notNull(),
  invoiceNumber: text("invoice_number"),
  vendorId: uuid("vendor_id"),
  issueDate: date("issue_date").notNull(),
  supplyAmount: integer("supply_amount").notNull(),
  vatAmount: integer("vat_amount").notNull(),
  totalAmount: integer("total_amount").notNull(),
  items: jsonb("items"),
  status: text("status").default("issued"),
  memo: text("memo"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const taxPayroll = pgTable("tax_payroll", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  siteId: uuid("site_id").references(() => sites.id),
  workerId: uuid("worker_id").references(() => workers.id),
  workerName: text("worker_name").notNull(),
  workerType: text("worker_type").notNull(),
  payPeriod: text("pay_period"),
  workDays: integer("work_days"),
  grossAmount: integer("gross_amount").notNull(),
  incomeTax: integer("income_tax").default(0),
  localTax: integer("local_tax").default(0),
  nationalPension: integer("national_pension").default(0),
  healthInsurance: integer("health_insurance").default(0),
  employmentInsurance: integer("employment_insurance").default(0),
  netAmount: integer("net_amount").notNull(),
  isPaid: boolean("is_paid").default(false),
  paidAt: date("paid_at"),
  paymentMethod: text("payment_method"),
  memo: text("memo"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const taxCalendar = pgTable("tax_calendar", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  title: text("title").notNull(),
  type: text("type"),
  dueDate: date("due_date").notNull(),
  status: text("status").default("upcoming"),
  description: text("description"),
  amount: integer("amount"),
  completedAt: timestamp("completed_at"),
  autoGenerated: boolean("auto_generated").default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const taxAiConsultations = pgTable("tax_ai_consultations", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  category: text("category"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 구독/요금제 ───

export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id)
    .unique(),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  plan: text("plan").notNull().default("free"),
  billingCycle: text("billing_cycle").default("monthly"),
  status: text("status").notNull().default("active"),
  tossBillingKey: text("toss_billing_key"),
  tossCustomerKey: text("toss_customer_key"),
  trialEndsAt: timestamp("trial_ends_at"),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  canceledAt: timestamp("canceled_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const usageRecords = pgTable("usage_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  feature: text("feature").notNull(),
  period: text("period").notNull(),
  count: integer("count").notNull().default(0),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const billingRecords = pgTable("billing_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  subscriptionId: uuid("subscription_id").references(() => subscriptions.id),
  orderId: text("order_id").notNull().unique(),
  paymentKey: text("payment_key"),
  plan: text("plan").notNull(),
  billingCycle: text("billing_cycle").notNull().default("monthly"),
  amount: integer("amount").notNull(),
  status: text("status").notNull().default("pending"), // pending, paid, failed, refunded, canceled
  tossResponse: jsonb("toss_response"),
  failReason: text("fail_reason"),
  paidAt: timestamp("paid_at"),
  retryCount: integer("retry_count").notNull().default(0),
  nextRetryAt: timestamp("next_retry_at"),
  lastRetryAt: timestamp("last_retry_at"),
  maxRetries: integer("max_retries").notNull().default(3),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const webhookDeliveries = pgTable("webhook_deliveries", {
  id: uuid("id").defaultRandom().primaryKey(),
  tossEventId: text("toss_event_id").unique(), // For idempotency
  webhookName: text("webhook_name").notNull().default("toss_payment"),
  eventType: text("event_type").notNull(), // BILLING.PAYMENT.DONE, etc.
  status: text("status").notNull().default("pending"), // pending, processed, failed, dead_letter
  receiptSignature: text("receipt_signature").notNull(),
  payload: jsonb("payload").notNull(),
  processedAt: timestamp("processed_at"),
  errorMessage: text("error_message"),
  processAttempt: integer("process_attempt").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 분석권 ───

export const analysisCredits = pgTable("analysis_credits", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id)
    .unique(),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  totalCredits: integer("total_credits").notNull().default(0),
  usedCredits: integer("used_credits").notNull().default(0),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const analysisResults = pgTable("analysis_results", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  area: real("area").notNull(),
  grade: text("grade").notNull(),
  buildingType: text("building_type").default("apt"),
  profitRate: real("profit_rate").default(20),
  overheadRate: real("overhead_rate").default(6),
  vatEnabled: boolean("vat_enabled").default(false),
  resultData: jsonb("result_data"),
  creditUsed: boolean("credit_used").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 쓰레드 마케팅 자동화 ───

export const threadsAccount = pgTable("threads_account", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  username: text("username").notNull(),
  accessToken: text("access_token"),
  isConnected: boolean("is_connected").notNull().default(false),
  connectedAt: timestamp("connected_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const threadsTemplates = pgTable("threads_templates", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  name: text("name").notNull(),
  category: text("category").notNull(), // 시공완료, 시공팁, 고객후기, 프로모션, 일상
  contentTemplate: text("content_template").notNull(),
  hashtagTemplate: text("hashtag_template"),
  isActive: boolean("is_active").notNull().default(true),
  usageCount: integer("usage_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const threadsPosts = pgTable("threads_posts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  siteId: uuid("site_id").references(() => sites.id),
  title: text("title"),
  content: text("content").notNull(),
  hashtags: text("hashtags"),
  imageUrls: jsonb("image_urls"),
  status: text("status").notNull().default("작성중"), // 작성중, 예약, 발행완료, 실패
  scheduledAt: timestamp("scheduled_at"),
  publishedAt: timestamp("published_at"),
  threadsPostId: text("threads_post_id"),
  likes: integer("likes").notNull().default(0),
  comments: integer("comments").notNull().default(0),
  views: integer("views").notNull().default(0),
  templateId: uuid("template_id"),
  autoRuleId: uuid("auto_rule_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const threadsAutoRules = pgTable("threads_auto_rules", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  name: text("name").notNull(),
  type: text("type").notNull(), // 시공완료자동, 정기포스팅, 시공사진자동, 프로모션자동
  templateId: uuid("template_id").references(() => threadsTemplates.id),
  schedule: jsonb("schedule"),
  isActive: boolean("is_active").notNull().default(true),
  lastTriggeredAt: timestamp("last_triggered_at"),
  triggerCount: integer("trigger_count").notNull().default(0),
  config: jsonb("config"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const threadsComments = pgTable("threads_comments", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  postId: uuid("post_id")
    .notNull()
    .references(() => threadsPosts.id, { onDelete: "cascade" }),
  authorName: text("author_name").notNull(),
  commentText: text("comment_text").notNull(),
  replyText: text("reply_text"),
  replyStatus: text("reply_status").notNull().default("대기"), // 대기, 완료, 건너뜀
  isAutoReply: boolean("is_auto_reply").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 마케팅 자동화 (공통) ───

export const marketingChannels = pgTable("marketing_channels", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  channel: text("channel").notNull(), // threads, instagram, naver_blog, youtube, meta_ads
  accountName: text("account_name"),
  accountId: text("account_id"),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  tokenExpiresAt: timestamp("token_expires_at"),
  settings: jsonb("settings"),
  isActive: boolean("is_active").default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const marketingContent = pgTable("marketing_content", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  siteId: uuid("site_id").references(() => sites.id),
  title: text("title").notNull(),
  body: text("body").notNull(),
  contentType: text("content_type").notNull().default("text"), // text, image, carousel, video
  mediaUrls: jsonb("media_urls"), // string[]
  thumbnailUrl: text("thumbnail_url"),
  tags: jsonb("tags"), // string[]
  category: text("category"), // 시공사례, 비포애프터, 자재소개, 팁/노하우 등
  targetChannels: jsonb("target_channels"), // string[]
  aiGenerated: boolean("ai_generated").default(false),
  aiPrompt: text("ai_prompt"),
  status: text("status").notNull().default("draft"), // draft, ready, archived
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const marketingPosts = pgTable("marketing_posts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  contentId: uuid("content_id").references(() => marketingContent.id),
  channel: text("channel").notNull(), // threads, instagram, naver_blog, youtube, meta_ads
  channelPostId: text("channel_post_id"),
  channelPostUrl: text("channel_post_url"),
  title: text("title"),
  body: text("body"),
  mediaUrls: jsonb("media_urls"),
  hashtags: jsonb("hashtags"), // string[]
  scheduledAt: timestamp("scheduled_at"),
  publishedAt: timestamp("published_at"),
  status: text("status").notNull().default("draft"), // draft, scheduled, publishing, published, failed
  errorMessage: text("error_message"),
  utmSource: text("utm_source"),
  utmMedium: text("utm_medium"),
  utmCampaign: text("utm_campaign"),
  utmContent: text("utm_content"),
  engagement: jsonb("engagement"), // { likes, comments, shares, reach, impressions }
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const marketingInquiries = pgTable("marketing_inquiries", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  customerId: uuid("customer_id").references(() => customers.id),
  customerName: text("customer_name").notNull(),
  phone: text("phone"),
  email: text("email"),
  channel: text("channel").notNull(), // 네이버, 인스타, 유튜브, 스레드, 지인소개, 현수막, 기타
  content: text("content"),
  status: text("status").notNull().default("신규"), // 신규, 상담중, 견적발송, 계약완료, 실패
  utmSource: text("utm_source"),
  utmMedium: text("utm_medium"),
  utmCampaign: text("utm_campaign"),
  utmContent: text("utm_content"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const marketingCampaigns = pgTable("marketing_campaigns", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  channel: text("channel").notNull(),
  externalCampaignId: text("external_campaign_id"),
  name: text("name").notNull(),
  startDate: date("start_date"),
  endDate: date("end_date"),
  budget: integer("budget").default(0),
  spent: integer("spent").default(0),
  inquiries: integer("inquiries").default(0),
  contracts: integer("contracts").default(0),
  contractAmount: integer("contract_amount").default(0),
  status: text("status").default("active"), // active, paused, completed
  metrics: jsonb("metrics"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const marketingKeywords = pgTable("marketing_keywords", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  keyword: text("keyword").notNull(),
  channel: text("channel").notNull(), // naver, youtube, google
  currentRank: integer("current_rank"),
  previousRank: integer("previous_rank"),
  searchVolume: integer("search_volume"),
  targetUrl: text("target_url"),
  lastCheckedAt: timestamp("last_checked_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── SMS/알림톡 리드 자동화 ───

export const smsLeads = pgTable("sms_leads", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  source: text("source").notNull().default("naver_cafe"), // naver_cafe, instagram, referral, manual, landing_page
  sourceUrl: text("source_url"),
  sourceKeyword: text("source_keyword"),
  grade: text("grade").default("C"), // A, B, C
  score: integer("score").default(0),
  scoringFactors: jsonb("scoring_factors"), // { urgency, budget, readiness, ... }
  status: text("status").notNull().default("new"), // new, contacted, responding, qualified, converted, lost
  customerId: uuid("customer_id").references(() => customers.id),
  area: text("area"), // 지역
  buildingType: text("building_type"),
  areaPyeong: real("area_pyeong"),
  budget: text("budget"),
  timeline: text("timeline"), // 시공 희망 시기
  memo: text("memo"),
  lastContactedAt: timestamp("last_contacted_at"),
  convertedAt: timestamp("converted_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const smsCampaigns = pgTable("sms_campaigns", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  name: text("name").notNull(),
  type: text("type").notNull().default("drip"), // drip, blast, trigger
  status: text("status").notNull().default("draft"), // draft, active, paused, completed
  targetGrade: jsonb("target_grade"), // ["A", "B"]
  targetSource: jsonb("target_source"), // ["naver_cafe"]
  steps: jsonb("steps"), // [{ day: 0, channel: "sms", templateId: "..." }, ...]
  totalSent: integer("total_sent").default(0),
  totalDelivered: integer("total_delivered").default(0),
  totalOpened: integer("total_opened").default(0),
  totalConverted: integer("total_converted").default(0),
  startDate: date("start_date"),
  endDate: date("end_date"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const smsOutreachLog = pgTable("sms_outreach_log", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  leadId: uuid("lead_id").references(() => smsLeads.id),
  campaignId: uuid("campaign_id").references(() => smsCampaigns.id),
  channel: text("channel").notNull().default("sms"), // sms, alimtalk
  templateType: text("template_type"), // first_contact, follow_up, portfolio, promotion, maintenance, referral
  content: text("content").notNull(),
  recipientPhone: text("recipient_phone").notNull(),
  status: text("status").notNull().default("pending"), // pending, sent, delivered, failed, opened, clicked
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  openedAt: timestamp("opened_at"),
  clickedAt: timestamp("clicked_at"),
  externalMessageId: text("external_message_id"), // Solapi message ID
  errorMessage: text("error_message"),
  stepIndex: integer("step_index"), // drip campaign step
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const smsConversions = pgTable("sms_conversions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  leadId: uuid("lead_id").notNull().references(() => smsLeads.id),
  campaignId: uuid("campaign_id").references(() => smsCampaigns.id),
  outreachLogId: uuid("outreach_log_id").references(() => smsOutreachLog.id),
  type: text("type").notNull(), // consultation, estimate, contract
  amount: integer("amount"),
  memo: text("memo"),
  convertedAt: timestamp("converted_at").notNull().defaultNow(),
});

export const smsContent = pgTable("sms_content", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  name: text("name").notNull(),
  channel: text("channel").notNull().default("sms"), // sms, alimtalk
  templateType: text("template_type").notNull(), // first_contact, follow_up, portfolio, promotion, maintenance, referral
  subject: text("subject"),
  body: text("body").notNull(),
  variables: jsonb("variables"), // ["{{고객명}}", "{{지역}}", ...]
  isActive: boolean("is_active").default(true),
  usageCount: integer("usage_count").default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const smsCrawlLog = pgTable("sms_crawl_log", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  source: text("source").notNull(), // naver_cafe
  keyword: text("keyword").notNull(),
  postsScanned: integer("posts_scanned").default(0),
  leadsFound: integer("leads_found").default(0),
  status: text("status").notNull().default("running"), // running, completed, failed
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
});

// ─── 알림 시스템 ───

export const notifications = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  type: text("type").notNull(), // payment_overdue, phase_delayed, material_needed, contract_signed, site_completed, system
  title: text("title").notNull(),
  message: text("message"),
  link: text("link"), // 클릭 시 이동할 앱 내 경로
  metadata: jsonb("metadata"), // 추가 데이터 (siteId, contractId 등)
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── AI 공정매니저 (소비자용 공정표 플래너) ───

export const schedulePlans = pgTable("schedule_plans", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  siteName: text("site_name").notNull(),
  siteAddress: text("site_address"),
  startDate: date("start_date").notNull(),
  memo: text("memo"),
  sizeId: text("size_id").notNull(), // 10s, 20s, 30s, 40s, 50p
  selectedTrades: jsonb("selected_trades").notNull(), // string[] of trade IDs
  season: text("season").notNull(), // spring, summer, fall, winter
  resultJson: jsonb("result_json"), // full buildSchedule output
  status: text("status").notNull().default("draft"), // draft, in_progress, completed
  tradeProgress: jsonb("trade_progress"), // Record<tradeId, { status, completedAt? }>
  isPublic: boolean("is_public").notNull().default(false),
  shareToken: text("share_token").unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Q&A 자동 생성 게시판 ───
export const qnaPosts = pgTable("qna_posts", {
  id: serial("id").primaryKey(),
  service: text("service").notNull().default("interior"),
  title: text("title").notNull(),
  content: text("content").notNull(),
  answer: text("answer"),
  authorId: text("author_id").notNull(), // "user_" + random 8 chars
  authorRole: text("author_role").notNull(), // ceo | director | manager | designer
  category: text("category").notNull(), // site_management | staff_management | revenue | client_handling | process | tools_system | other
  status: text("status").notNull().default("answered"), // answered | pending
  viewCount: integer("view_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull(),
  answeredAt: timestamp("answered_at"),
});

// ─── 하자관리 ───

export const defects = pgTable("defects", {
  id: uuid("id").defaultRandom().primaryKey(),
  siteId: uuid("site_id")
    .notNull()
    .references(() => sites.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  tradeId: text("trade_id").notNull(), // 공종 ID (demolition, plumbing 등)
  tradeName: text("trade_name").notNull(), // 공종 표시명 (철거, 배관 등)
  title: text("title").notNull(),
  description: text("description"),
  photoUrls: jsonb("photo_urls"), // string[]
  severity: text("severity").notNull(), // minor, major, critical
  status: text("status").notNull().default("reported"), // reported, in_progress, resolved, closed
  reportedBy: text("reported_by").references(() => user.id),
  assignedTo: text("assigned_to"), // 담당 업체/기사 ID 또는 이름
  assignedToName: text("assigned_to_name"),
  resolutionNote: text("resolution_note"),
  resolutionPhotoUrls: jsonb("resolution_photo_urls"), // string[]
  reportedAt: timestamp("reported_at").notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at"),
  closedAt: timestamp("closed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── 일일 업무일지 ───

export const dailyLogs = pgTable("daily_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  siteId: uuid("site_id")
    .notNull()
    .references(() => sites.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  authorName: text("author_name").notNull(),
  logDate: date("log_date").notNull(),
  tradesWorked: jsonb("trades_worked"), // string[] 공종 ID 배열
  tradesWorkedNames: jsonb("trades_worked_names"), // string[] 공종 표시명
  summary: text("summary").notNull(),
  detail: text("detail"),
  photoUrls: jsonb("photo_urls"), // string[]
  issues: text("issues"),
  nextDayPlan: text("next_day_plan"),
  weather: text("weather"), // sunny, cloudy, rainy, snowy, hot, cold
  workerCount: integer("worker_count").default(1),
  sharedToCustomer: boolean("shared_to_customer").default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  unique("daily_logs_site_author_date_idx").on(table.siteId, table.userId, table.logDate),
]);

// ─── 수금관리 ───

export const billings = pgTable("billings", {
  id: uuid("id").defaultRandom().primaryKey(),
  siteId: uuid("site_id")
    .notNull()
    .references(() => sites.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  milestoneName: text("milestone_name").notNull(), // "철거 완료", "목공 완료" 등
  tradeId: text("trade_id"), // 연결된 공종 (선택)
  milestoneOrder: integer("milestone_order").default(0),
  amount: integer("amount").notNull(), // 공급가액 (원)
  taxAmount: integer("tax_amount").default(0), // 부가세
  status: text("status").notNull().default("pending"), // pending, invoiced, paid, overdue, cancelled
  dueDate: date("due_date"),
  invoicedAt: timestamp("invoiced_at"),
  paidAt: timestamp("paid_at"),
  invoiceNumber: text("invoice_number"),
  paymentMethod: text("payment_method"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── 활동 이력 (전체 모듈 공용) ───

export const activityLog = pgTable("activity_log", {
  id: uuid("id").defaultRandom().primaryKey(),
  siteId: uuid("site_id").references(() => sites.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  actorName: text("actor_name"),
  action: text("action").notNull(), // defect_created, log_submitted, billing_paid 등
  targetType: text("target_type"), // defect, daily_log, billing
  targetId: uuid("target_id"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 출퇴근/출역 관리 ───

export const attendance = pgTable("attendance", {
  id: uuid("id").defaultRandom().primaryKey(),
  siteId: uuid("site_id")
    .notNull()
    .references(() => sites.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  memberId: uuid("member_id").references(() => workers.id),
  memberName: text("member_name").notNull(),
  role: text("role").notNull(), // 목수, 전기, 설비, 타일, 도배 등
  workDate: date("work_date").notNull(),
  checkIn: text("check_in"), // "08:30" HH:mm
  checkOut: text("check_out"), // "17:30" HH:mm
  hoursWorked: real("hours_worked"),
  overtimeHours: real("overtime_hours").default(0),
  status: text("status").notNull().default("present"), // present, absent, half_day, holiday
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── 알림 큐 (자동화) ───

export const notificationQueue = pgTable("notification_queue", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  eventType: text("event_type").notNull(), // phase_delayed, payment_due, defect_status, billing_overdue, photo_upload
  eventPayload: jsonb("event_payload").notNull(), // { siteId, siteName, ... }
  processed: boolean("processed").notNull().default(false),
  processedAt: timestamp("processed_at"),
  retryCount: integer("retry_count").notNull().default(0),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 알림 설정 (워크스페이스별) ───

export const notificationSettings = pgTable("notification_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  eventType: text("event_type").notNull(), // phase_delayed, payment_due 등
  inAppEnabled: boolean("in_app_enabled").notNull().default(true),
  smsEnabled: boolean("sms_enabled").notNull().default(false),
  smsRecipientPhone: text("sms_recipient_phone"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  unique("notification_settings_ws_event_idx").on(table.workspaceId, table.eventType),
]);

// ─── 알림 수신자 ───

export const notificationRecipients = pgTable("notification_recipients", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  role: text("role").notNull(), // foreman, supplier, manager
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 알림 발송 로그 ───

export const notificationLogs = pgTable("notification_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  queueId: uuid("queue_id").references(() => notificationQueue.id),
  channel: text("channel").notNull(), // in_app, sms
  recipient: text("recipient").notNull(), // userId or phone
  eventType: text("event_type").notNull(),
  title: text("title").notNull(),
  message: text("message"),
  status: text("status").notNull(), // sent, failed
  errorMessage: text("error_message"),
  solapiMessageId: text("solapi_message_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 피처 플래그 ───

export const featureFlags = pgTable("feature_flags", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: text("key").notNull().unique(),
  enabled: boolean("enabled").notNull().default(false),
  allowedWorkspaces: jsonb("allowed_workspaces"), // string[] (null = 전체)
  rolloutPercent: integer("rollout_percent").default(100),
  description: text("description"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── 고객 변경요청 (Phase 2) ───

export const changeRequests = pgTable("change_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  siteId: uuid("site_id")
    .notNull()
    .references(() => sites.id, { onDelete: "cascade" }),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  tokenId: uuid("token_id").references(() => customerPortalTokens.id),
  customerName: text("customer_name").notNull(),
  category: text("category").notNull(), // design_change, material_change, schedule_change, defect_report, other
  title: text("title").notNull(),
  description: text("description"),
  photoUrls: jsonb("photo_urls"), // string[]
  status: text("status").notNull().default("pending"), // pending, reviewed, approved, rejected
  reviewedBy: text("reviewed_by"),
  reviewNote: text("review_note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ============================================================
// 인테리어코치 schema.ts 추가분 (Antigravity 통합)
// ============================================================
// 인테리어코치는 이미 대부분의 테이블이 있음.
// 추가 필요한 것: CWICR, 시장가, zone_ranges, n8n 로그
// 기존 schema.ts 맨 아래에 이 내용을 추가하세요.
// ============================================================

// ─── CWICR 공종 마스터 DB (DDC Skills) ───

export const cwicr_items = pgTable("cwicr_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  category: text("category").notNull(),
  categoryEn: text("category_en"), // i18n
  subcategory: text("subcategory"),
  subcategoryEn: text("subcategory_en"), // i18n
  itemName: text("item_name").notNull(),
  itemNameEn: text("item_name_en"), // i18n
  unit: text("unit").default("EA"), // 코드 매핑으로 처리
  materialCost: integer("material_cost").default(0),
  laborCost: integer("labor_cost").default(0),
  expenseCost: integer("expense_cost").default(0),
  totalUnitCost: integer("total_unit_cost").default(0),
  region: text("region").default("전국"), // 코드 매핑으로 처리
  source: text("source").default("CWICR"),
  year: integer("year").default(2026),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── 18개 공종 ↔ CWICR 매핑 ───

export const gyeonjeokCategoryMap = pgTable("gyeonjeok_category_map", {
  id: uuid("id").defaultRandom().primaryKey(),
  gyeonjeokCategory: text("gyeonjeok_category").notNull(),
  gyeonjeokCategoryEn: text("gyeonjeok_category_en"), // i18n
  cwicr_category: text("cwicr_category").notNull(),
  aliases: jsonb("aliases").$type<string[]>().default([]),
  matchConfidence: real("match_confidence").default(0.85),
  displayOrder: integer("display_order").default(99),
});

// ─── 시장가 샘플 (Firecrawl 크롤링) ───

export const marketPriceSamples = pgTable("market_price_samples", {
  id: uuid("id").defaultRandom().primaryKey(),
  source: text("source").notNull(),
  sourceType: text("source_type").default("marketplace"),
  category: text("category").notNull(),
  originalCategoryName: text("original_category_name"),
  costManwon: real("cost_manwon"),
  areaPyeong: real("area_pyeong"),
  costPerPyeong: real("cost_per_pyeong"),
  region: text("region").default("미상"),
  crawledAt: timestamp("crawled_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 5-Zone 레인지 ───

export const zoneRanges = pgTable("zone_ranges", {
  id: uuid("id").defaultRandom().primaryKey(),
  category: text("category").notNull(),
  zone: text("zone").notNull(),
  zoneDisplay: text("zone_display").notNull(),
  minPerPyeong: real("min_per_pyeong"),
  maxPerPyeong: real("max_per_pyeong"),
  medianPerPyeong: real("median_per_pyeong"),
  sampleCount: integer("sample_count").default(0),
  totalSamples: integer("total_samples").default(0),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── 전자서명 ───

export const signatureRequests = pgTable("signature_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id),
  siteId: uuid("site_id").references(() => sites.id),
  documentType: text("document_type").notNull(), // estimate, contract, defect_confirm, completion
  documentId: uuid("document_id"), // 연결된 견적/계약 ID
  title: text("title").notNull(),
  description: text("description"),
  requestedBy: text("requested_by")
    .notNull()
    .references(() => user.id),
  signerName: text("signer_name").notNull(),
  signerEmail: text("signer_email"),
  signerPhone: text("signer_phone"),
  signerToken: text("signer_token").notNull().unique(), // 서명 링크용 고유 토큰
  status: text("status").notNull().default("pending"), // pending, signed, expired, canceled
  signedAt: timestamp("signed_at"),
  expiresAt: timestamp("expires_at").notNull(),
  signatureImageUrl: text("signature_image_url"), // Vercel Blob URL
  signedIp: text("signed_ip"),
  signedUserAgent: text("signed_user_agent"),
  documentHash: text("document_hash"), // 서명 시점 문서 내용 SHA-256
  pdfUrl: text("pdf_url"), // 서명 완료 후 생성된 PDF URL
  metadata: jsonb("metadata"), // 추가 데이터 (서명 좌표 등)
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── 트래킹 링크 ───

export const trackingLinks = pgTable("tracking_links", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id),
  siteId: uuid("site_id").references(() => sites.id),
  token: text("token").notNull().unique(), // URL 토큰
  targetType: text("target_type").notNull(), // estimate, contract, portal, custom
  targetId: uuid("target_id"), // 연결된 문서 ID
  targetUrl: text("target_url").notNull(), // 실제 이동할 내부 경로
  recipientName: text("recipient_name"), // 수신자 이름
  recipientContact: text("recipient_contact"), // 이메일 또는 전화번호
  createdBy: text("created_by")
    .notNull()
    .references(() => user.id),
  isActive: boolean("is_active").notNull().default(true),
  expiresAt: timestamp("expires_at"),
  totalViews: integer("total_views").notNull().default(0),
  uniqueViews: integer("unique_views").notNull().default(0),
  lastViewedAt: timestamp("last_viewed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const trackingPageViews = pgTable("tracking_page_views", {
  id: uuid("id").defaultRandom().primaryKey(),
  linkId: uuid("link_id")
    .notNull()
    .references(() => trackingLinks.id, { onDelete: "cascade" }),
  sessionId: text("session_id").notNull(), // 브라우저 세션 구분
  viewerIp: text("viewer_ip"),
  userAgent: text("user_agent"),
  referrer: text("referrer"),
  section: text("section"), // 현재 보고 있는 섹션 (견적 항목명 등)
  scrollDepth: integer("scroll_depth"), // 0~100%
  dwellTimeSeconds: integer("dwell_time_seconds").default(0), // 체류시간 (초)
  isActive: boolean("is_active").notNull().default(true), // 현재 보고 있는 중인지
  startedAt: timestamp("started_at").notNull().defaultNow(),
  lastPingAt: timestamp("last_ping_at").notNull().defaultNow(),
  endedAt: timestamp("ended_at"),
});

// ─── n8n 웹훅 로그 ───

export const n8nWebhookLogs = pgTable("n8n_webhook_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  webhookName: text("webhook_name").notNull(),
  payload: jsonb("payload").notNull(),
  responseStatus: integer("response_status"),
  responseBody: text("response_body"),
  executedAt: timestamp("executed_at").notNull().defaultNow(),
});

// ─── CRON 실행 로그 (AI-14) ───

/**
 * Vercel CRON 실행 결과를 기록한다.
 * - `success`: 핸들러가 에러 없이 완료되었는지
 * - `processed`: 처리 건수 (핸들러가 반환한 숫자 지표)
 * - `metadata`: 핸들러가 반환한 추가 지표 (JSON)
 * - `errorMessage` / `errorStack`: 실패 시 에러 상세
 * - 실패 시 Slack/이메일 알림을 보내고, 최근 연속 실패 수를 조회해 에스컬레이션할 때 사용한다.
 */
export const cronExecutionLogs = pgTable("cron_execution_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  cronName: text("cron_name").notNull(),
  success: boolean("success").notNull(),
  processed: integer("processed").default(0),
  durationMs: integer("duration_ms").notNull(),
  metadata: jsonb("metadata"),
  errorMessage: text("error_message"),
  errorStack: text("error_stack"),
  startedAt: timestamp("started_at").notNull(),
  completedAt: timestamp("completed_at").notNull().defaultNow(),
});

// ─── 랜딩페이지: 데모 신청 ───

export const demoRequests = pgTable("demo_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyName: text("company_name").notNull(),
  ownerName: text("owner_name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  companySize: text("company_size").notNull(), // solo | small | medium | large
  currentPain: text("current_pain"),
  source: text("source"),
  status: text("status").notNull().default("new"), // new | contacted | scheduled | done
  notifiedAt: timestamp("notified_at"),
  contactedAt: timestamp("contacted_at"),
  scheduledAt: timestamp("scheduled_at"),
  completedAt: timestamp("completed_at"),
  memo: text("memo"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── 랜딩페이지: 이벤트 트래킹 ───

export const landingEvents = pgTable("landing_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  sessionId: text("session_id").notNull(),
  eventType: text("event_type").notNull(), // page_view | section_view | cta_click | scroll_depth
  sectionName: text("section_name"),
  ctaName: text("cta_name"),
  scrollDepth: integer("scroll_depth"),
  utmSource: text("utm_source"),
  utmMedium: text("utm_medium"),
  utmCampaign: text("utm_campaign"),
  referrer: text("referrer"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 마케팅 대행 (Phase 1) ───

// 본문 markdown 내 이미지 마커 + 위치 정보. Phase 4 복붙 UX에서
// 클립보드 복사 시 마커 텍스트를 본문에서 제거하고 발행 화면에는
// 시각적 placeholder만 보여주기 위한 메타.
export type AgencyImageMarker = {
  marker: string; // 본문에 박힌 토큰. 예: "[이미지1]"
  imageUrl: string;
  caption?: string | null;
  position?: {
    paragraphIndex?: number | null; // 단락 인덱스 (0-based)
    charOffset?: number | null; // 단락 내 문자 오프셋
    nodePath?: string | null; // 마크다운 AST 노드 경로 또는 CSS selector
  } | null;
};

// Phase 3 자재 단가 검증용 슬롯 (Phase 1에서는 미사용, 컬럼만 선행).
export type AgencyMaterialCitation = {
  materialId: string;
  mentionedPrice: number;
  verifiedPrice: number | null;
  deltaPct: number | null;
};

export const agencyClients = pgTable("agency_clients", {
  id: uuid("id").defaultRandom().primaryKey(),
  operatorWorkspaceId: uuid("operator_workspace_id")
    .notNull()
    .references(() => workspaces.id),
  linkedWorkspaceId: uuid("linked_workspace_id").references(() => workspaces.id),
  businessName: text("business_name").notNull(),
  contactPerson: text("contact_person"),
  contactPhone: text("contact_phone"),
  contactEmail: text("contact_email"),
  brandTone: jsonb("brand_tone"),
  targetAudience: text("target_audience"),
  categories: jsonb("categories").$type<string[]>(),
  region: text("region"),
  naverBlogUrl: text("naver_blog_url"),
  threadsHandle: text("threads_handle"),
  instagramBusinessId: text("instagram_business_id"),
  contractStart: date("contract_start"),
  contractMonths: integer("contract_months").notNull().default(3),
  monthlyPrice: integer("monthly_price").notNull().default(300000),
  status: text("status").notNull().default("active"), // active | paused | churned
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
});

export const agencyClientPortalTokens = pgTable("agency_client_portal_tokens", {
  id: uuid("id").defaultRandom().primaryKey(),
  clientId: uuid("client_id")
    .notNull()
    .references(() => agencyClients.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  status: text("status").notNull().default("active"), // active | rotated | revoked
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  lastUsedAt: timestamp("last_used_at"),
  // self-FK: SQL 마이그레이션에서 외래키 선언. Drizzle TS에서는 같은 테이블 참조
  // 클로저 패턴이 hoisting 이슈를 일으킬 수 있어 컬럼만 선언.
  rotatedToTokenId: uuid("rotated_to_token_id"),
  revokedAt: timestamp("revoked_at"),
  revokedBy: text("revoked_by").references(() => user.id),
  revokedReason: text("revoked_reason"),
});

export const agencyBrandAssets = pgTable("agency_brand_assets", {
  id: uuid("id").defaultRandom().primaryKey(),
  clientId: uuid("client_id")
    .notNull()
    .references(() => agencyClients.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // past_work | style_ref | logo | other
  imageUrl: text("image_url").notNull(),
  caption: text("caption"),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
});

export const agencyWeeklyUploads = pgTable("agency_weekly_uploads", {
  id: uuid("id").defaultRandom().primaryKey(),
  clientId: uuid("client_id")
    .notNull()
    .references(() => agencyClients.id, { onDelete: "cascade" }),
  weekOfDate: date("week_of_date").notNull(),
  imageUrls: jsonb("image_urls").$type<string[]>().notNull(),
  notesText: text("notes_text"),
  uploadedVia: text("uploaded_via").notNull().default("portal"), // portal | admin
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  // Phase 2: 일괄 180일 보관. NULL이면 영구 (Phase 5에서 클라이언트별 토글)
  retainUntil: timestamp("retain_until"),
});

export const agencyContentJobs = pgTable("agency_content_jobs", {
  id: uuid("id").defaultRandom().primaryKey(),
  clientId: uuid("client_id")
    .notNull()
    .references(() => agencyClients.id, { onDelete: "cascade" }),
  weeklyUploadId: uuid("weekly_upload_id").references(() => agencyWeeklyUploads.id),
  channel: text("channel").notNull(), // naver_blog | threads | instagram
  status: text("status").notNull().default("generating"), // generating | qc_failed | ready | published | cancelled
  generationAttempts: integer("generation_attempts").notNull().default(0),
  aiInputSnapshot: jsonb("ai_input_snapshot"),
  generatedAt: timestamp("generated_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const agencyContentDrafts = pgTable("agency_content_drafts", {
  id: uuid("id").defaultRandom().primaryKey(),
  jobId: uuid("job_id")
    .notNull()
    .unique()
    .references(() => agencyContentJobs.id, { onDelete: "cascade" }),
  title: text("title"),
  bodyMarkdown: text("body_markdown").notNull(),
  hashtags: jsonb("hashtags").$type<string[]>(),
  imageMarkers: jsonb("image_markers").$type<AgencyImageMarker[]>(),
  materialCitations: jsonb("material_citations").$type<AgencyMaterialCitation[]>(),
  qcScore: integer("qc_score"),
  qcFeedback: text("qc_feedback"),
  qcPassedAt: timestamp("qc_passed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const agencyPublications = pgTable("agency_publications", {
  id: uuid("id").defaultRandom().primaryKey(),
  draftId: uuid("draft_id")
    .notNull()
    .references(() => agencyContentDrafts.id, { onDelete: "cascade" }),
  channel: text("channel").notNull(),
  publishStartedAt: timestamp("publish_started_at"), // 네이버 복붙 흐름 "발행 시작" 시점
  publishedAt: timestamp("published_at"),
  publishDurationSeconds: integer("publish_duration_seconds"), // 네이버만 측정
  externalPostUrl: text("external_post_url"),
  searchRankCheckScheduledAt: timestamp("search_rank_check_scheduled_at"),
  searchRankResult: jsonb("search_rank_result"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const agencyAlerts = pgTable("agency_alerts", {
  id: uuid("id").defaultRandom().primaryKey(),
  clientId: uuid("client_id").references(() => agencyClients.id, { onDelete: "cascade" }),
  jobId: uuid("job_id").references(() => agencyContentJobs.id, { onDelete: "set null" }),
  publicationId: uuid("publication_id").references(() => agencyPublications.id, { onDelete: "set null" }),
  type: text("type").notNull(), // qc_3_fail | publish_overrun | sentiment_drop | other
  severity: text("severity").notNull().default("warning"), // info | warning | critical
  message: text("message").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: text("resolved_by").references(() => user.id),
});

export const agencyMonthlyReports = pgTable(
  "agency_monthly_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => agencyClients.id, { onDelete: "cascade" }),
    yearMonth: text("year_month").notNull(),
    totalPublished: integer("total_published").notNull().default(0),
    searchVisibility: jsonb("search_visibility"),
    avgPublishTimeSeconds: integer("avg_publish_time_seconds"),
    reportUrl: text("report_url"),
    generatedAt: timestamp("generated_at").notNull().defaultNow(),
  },
  (table) => [
    unique("agency_monthly_reports_client_month_idx").on(table.clientId, table.yearMonth),
  ],
);

// ─── 스펙북 ───
// 현장당 카탈로그 1개. 고객은 공유 토큰으로 선택 → submission 생성.
// 카탈로그 data: { categories: [{ id, name, options: [SpecOption] }] }
// SpecOption: { id, name, brand, model, spec, price, memo, imageUrl, color }

// ─── 업무일지 고객 공유 토큰 ───
// 현장(site)당 1개 활성 토큰. 한 토큰으로 그 현장의 모든 shared_to_customer=true 일지를 공개.
export const dailyLogShareTokens = pgTable("daily_log_share_tokens", {
  id: uuid("id").defaultRandom().primaryKey(),
  siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at"),
  revokedAt: timestamp("revoked_at"),
  createdBy: text("created_by").notNull().references(() => user.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const specbookCatalogs = pgTable("specbook_catalogs", {
  id: uuid("id").defaultRandom().primaryKey(),
  siteId: uuid("site_id")
    .notNull()
    .unique()
    .references(() => sites.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  data: jsonb("data").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const specbookTemplates = pgTable("specbook_templates", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  name: text("name").notNull(),
  description: text("description"),
  data: jsonb("data").notNull(),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const specbookShareTokens = pgTable("specbook_share_tokens", {
  id: uuid("id").defaultRandom().primaryKey(),
  siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at"),
  revokedAt: timestamp("revoked_at"),
  createdBy: text("created_by").notNull().references(() => user.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const specbookSubmissions = pgTable("specbook_submissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  tokenId: uuid("token_id").references(() => specbookShareTokens.id, { onDelete: "set null" }),
  customerName: text("customer_name").notNull(),
  customerSite: text("customer_site"),
  customerPhone: text("customer_phone"),
  selections: jsonb("selections").notNull(),
  status: text("status").notNull().default("new"), // new | confirmed
  memo: text("memo"),
  confirmedAt: timestamp("confirmed_at"),
  confirmedBy: text("confirmed_by").references(() => user.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── AI 사용량 로그 ───
// Anthropic 호출당 토큰 사용량 적재. 일/월 quota·청구 검증·이상 탐지에 사용.
export const aiUsage = pgTable("ai_usage", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  workspaceId: uuid("workspace_id").references(() => workspaces.id, { onDelete: "set null" }),
  endpoint: text("endpoint").notNull(),
  model: text("model").notNull(),
  inputTokens: integer("input_tokens").notNull().default(0),
  outputTokens: integer("output_tokens").notNull().default(0),
  cacheCreationTokens: integer("cache_creation_tokens").notNull().default(0),
  cacheReadTokens: integer("cache_read_tokens").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── 플랫폼(영감·스타일 탐색): 소비자 상담 리드 ───
// 소비자가 무드보드·스타일 테스트·간편 견적·사진 상세에서 남기는 상담 신청.
// 개인정보 수집·이용 동의 시각을 반드시 함께 저장한다.

export const consultLeads = pgTable(
  "consult_leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    phone: text("phone").notNull(), // 숫자만 (01012345678)
    regionSido: text("region_sido").notNull(),
    regionGu: text("region_gu"),
    propertyType: text("property_type"), // residential | commercial
    areaPyeong: integer("area_pyeong"),
    scope: jsonb("scope").$type<string[]>().notNull().default([]),
    budget: text("budget"),
    timing: text("timing"),
    message: text("message"),
    // 퍼널 컨텍스트
    entryPoint: text("entry_point").notNull().default("direct"),
    sourcePhotoId: text("source_photo_id"),
    styleResult: text("style_result"),
    moodboard: jsonb("moodboard").$type<string[]>().notNull().default([]),
    estimateMin: integer("estimate_min"), // 만원
    estimateMax: integer("estimate_max"), // 만원
    // 유입경로
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmTerm: text("utm_term"),
    utmContent: text("utm_content"),
    referrer: text("referrer"),
    landingPath: text("landing_path"),
    // 동의
    privacyAgreedAt: timestamp("privacy_agreed_at").notNull(),
    marketingAgreed: boolean("marketing_agreed").notNull().default(false),
    marketingAgreedAt: timestamp("marketing_agreed_at"),
    // 운영
    status: text("status").notNull().default("new"), // new | contacted | consulting | contracted | closed
    memo: text("memo"),
    notifiedAt: timestamp("notified_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("idx_consult_leads_created").on(t.createdAt),
    index("idx_consult_leads_phone").on(t.phone),
  ],
);

// ─── 플랫폼: 대표가 직접 올린 갤러리 사진 ───
// 이미지 파일은 Vercel Blob 에, 목록·태그·출처는 이 테이블에 둔다.

export type PlatformPhotoVariant = { w: number; url: string };

export const platformPhotos = pgTable(
  "platform_photos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    style: text("style").notNull(),
    space: text("space").notNull(),
    title: text("title"),
    sourceUrl: text("source_url"), // 예: Behance 프로젝트 주소
    author: text("author"), // 작가·저작권자 이름
    permissionConfirmed: boolean("permission_confirmed").notNull().default(false),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    variants: jsonb("variants").$type<PlatformPhotoVariant[]>().notNull(),
    status: text("status").notNull().default("published"), // published | hidden
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("idx_platform_photos_status_created").on(t.status, t.createdAt)],
);
