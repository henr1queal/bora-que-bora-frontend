// Tipos espelhando os DTOs do core-api / tickets-api (../worldcup-tickets).
// Mantenha em sincronia manualmente — não há geração automática de client hoje.

export const BRAZILIAN_STATES = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
  "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC",
  "SP", "SE", "TO",
] as const;

export type BrazilianState = (typeof BRAZILIAN_STATES)[number];

export const BRAZILIAN_STATE_NAMES: Record<BrazilianState, string> = {
  AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia",
  CE: "Ceará", DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás",
  MA: "Maranhão", MT: "Mato Grosso", MS: "Mato Grosso do Sul",
  MG: "Minas Gerais", PA: "Pará", PB: "Paraíba", PR: "Paraná",
  PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte",
  RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina",
  SP: "São Paulo", SE: "Sergipe", TO: "Tocantins",
};

export type EventStatus = "DRAFT" | "PENDING_REVIEW" | "PUBLISHED" | "CANCELLED";

export const AGE_RATINGS = ["FREE", "TEN", "TWELVE", "FOURTEEN", "SIXTEEN", "EIGHTEEN"] as const;
export type AgeRating = (typeof AGE_RATINGS)[number];

export const AGE_RATING_LABELS: Record<AgeRating, string> = {
  FREE: "Livre",
  TEN: "10 anos",
  TWELVE: "12 anos",
  FOURTEEN: "14 anos",
  SIXTEEN: "16 anos",
  EIGHTEEN: "18 anos",
};

/** Cores oficiais da classificação indicativa do Ministério da Justiça — reforça o aviso visualmente. */
export const AGE_RATING_COLORS: Record<AgeRating, string> = {
  FREE: "bg-green-600 text-white",
  TEN: "bg-blue-600 text-white",
  TWELVE: "bg-yellow-500 text-black",
  FOURTEEN: "bg-orange-500 text-white",
  SIXTEEN: "bg-red-600 text-white",
  EIGHTEEN: "bg-black text-white",
};
export type BatchStatus = "SCHEDULED" | "ACTIVE" | "SOLD_OUT" | "CLOSED";
export type OrderStatus =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "REFUNDED"
  | "CANCELLED"
  | "REFUND_FAILED";

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number; // página atual, 0-indexed
  size: number;
  first: boolean;
  last: boolean;
}

export interface CompanyOutput {
  id: string;
  ownerUserId: string;
  name: string;
  document: string;
  contactEmail: string;
  contactPhone: string;
  about: string | null;
  asaasWalletId: string | null;
  walletVerifiedAt: string | null; // ISO instant — nulo até o pagamento de teste confirmar o walletId
}

export type WalletVerificationStatus = "PENDING_CHECKOUT" | "AWAITING_PAYMENT" | "PAID" | "REFUNDED" | "FAILED";

export interface WalletVerificationOutput {
  id: string;
  amount: number;
  status: WalletVerificationStatus;
  checkoutUrl: string | null;
  failureReason: string | null;
  createdAt: string; // ISO instant
  paidAt: string | null;
}

export interface EventOutput {
  id: string;
  companyId: string;
  name: string;
  description: string; // HTML sanitizado no servidor
  state: BrazilianState;
  city: string;
  street: string;
  startsAt: string; // ISO instant
  status: EventStatus;
  imageUrl: string | null;
  imageThumbnailUrl: string | null;
  rejectionReason: string | null;
  gatesOpen: boolean;
  ageRating: AgeRating | null;
  refundCutoffHours: number;
  holderNameChangeEnabled: boolean;
  holderNameChangeCutoffHours: number | null;
  endsAt: string | null;
  endedAt: string | null;
}

export interface EventStatsOutput {
  ticketsSold: number;
  ordersPaid: number;
  ordersPending: number;
  amountReceived: string;
  amountPending: string;
  ordersWithCoupon: number;
  totalDiscountAmount: string;
}

/** Só ROOT — faturamento da plataforma inteira, sempre baseado em pedidos PAID. */
export interface PlatformStatsOutput {
  ticketsSold: number;
  ordersPaid: number;
  grossRevenue: string;
  platformProfit: string;
  producerPayout: string;
}

export interface TicketTypeOutput {
  id: string;
  eventId: string;
  name: string;
  displayOrder: number;
}

export interface BatchOutput {
  id: string;
  ticketTypeId: string;
  name: string;
  sequence: number;
  price: string; // BigDecimal serializado como string
  quantityTotal: number;
  quantityAvailable: number;
  status: BatchStatus;
  startsAt: string | null;
  endsAt: string | null;
}

export interface OrderOutput {
  id: string;
  reservationId: string;
  eventId: string;
  eventName: string | null;
  ticketTypeId: string;
  ticketTypeName: string | null;
  batchId: string;
  batchName: string | null;
  quantity: number;
  unitPrice: string;
  subtotalAmount: string;
  serviceFeeAmount: string;
  totalAmount: string;
  status: OrderStatus;
  paymentUrl: string | null;
  buyerName: string | null;
  buyerEmail: string | null;
  createdAt: string;
  refundCutoffHours: number | null;
  couponCode: string | null;
  discountAmount: string;
}

export type DiscountType = "PERCENTAGE" | "FIXED";

export interface CouponOutput {
  id: string;
  eventId: string;
  code: string;
  discountType: DiscountType;
  discountValue: string;
  maxUses: number | null;
  usesCount: number;
  active: boolean;
}

export interface CouponValidationOutput {
  valid: boolean;
  message: string;
  discountType: DiscountType | null;
  discountValue: string | null;
}

export interface ReferrerOutput {
  id: string;
  eventId: string;
  name: string;
  email: string;
  commissionPercentage: string;
  code: string;
  active: boolean;
  paidOrders: number;
  totalCommissionAmount: string;
}

export interface BookingOutput {
  reservationId: string;
  batchId: string;
  quantity: number;
  expiresAt: string;
}

export type TicketStatus = "VALID" | "USED" | "CANCELLED" | "TRANSFERRED";

export interface TicketOutput {
  id: string;
  orderId: string;
  eventId: string;
  sequenceInOrder: number;
  code: string;
  holderName: string | null;
  status: TicketStatus;
  usedAt: string | null;
  transferredAt: string | null;
  // Já resolvido pelo backend (nunca expõe o ID de outra conta) — só usar isso pra decidir ações.
  mine: boolean;
}

export type CompanyMemberStatus = "PENDING" | "ACTIVE";

export interface EventStaffOutput {
  id: string;
  eventId: string;
  email: string;
  memberStatus: CompanyMemberStatus;
}

export interface MyCompanyMembershipOutput {
  companyId: string;
  companyName: string;
}

export interface MyDoorControlEventOutput {
  eventId: string;
  eventName: string;
  companyName: string;
  startsAt: string;
}

export interface DoorControlTicketOutput {
  id: string;
  buyerName: string;
  buyerCpfCnpj: string | null;
  holderName: string | null;
  sequenceInOrder: number;
  status: TicketStatus;
  usedAt: string | null;
}

export interface TicketCheckinHistoryOutput {
  id: string;
  holderName: string;
  buyerName: string;
  sequenceInOrder: number;
  usedAt: string;
  validatedByName: string;
}

export interface TicketLookupOutput {
  holderName: string | null;
  buyerName: string | null;
  ticketTypeName: string | null;
  status: TicketStatus;
  usedAt: string | null;
  sequenceInOrder: number;
  totalInOrder: number;
  transferredAt: string | null;
}

export type TicketTransferStatus = "PENDING" | "ACCEPTED" | "CANCELLED" | "EXPIRED";

export interface TicketTransferOutput {
  id: string;
  originalTicketId: string;
  recipientEmail: string;
  status: TicketTransferStatus;
  expiresAt: string;
}

export interface TicketTransferDetailsOutput {
  eventName: string | null;
  ticketTypeName: string | null;
  recipientEmail: string;
  recipientHasAccount: boolean;
  status: TicketTransferStatus;
  expired: boolean;
  canAccept: boolean;
}

export interface UserAdminOutput {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ROOT";
  status: "ACTIVE" | "BANNED";
  createdAt: string;
}
