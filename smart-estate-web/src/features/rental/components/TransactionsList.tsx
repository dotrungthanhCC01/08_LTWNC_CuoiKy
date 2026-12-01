"use client";

import { TransactionTable } from "@/features/rental/components/PaymentTable";

/** Lịch sử giao dịch của chủ trọ: dùng chung bảng của trang Thanh toán, nhãn theo góc nhìn chủ trọ */
export const TransactionsList = () => <TransactionTable role="landlord" />;
