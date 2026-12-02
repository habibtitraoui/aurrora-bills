import { Document, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer';

/**
 * Server-rendered A4 invoice.
 *
 * Arabic text is rendered with the built-in Helvetica fallback, which covers
 * the Latin labels used here; item titles are printed exactly as stored in the
 * order snapshots. (Full Arabic shaping needs an embedded font — see README.)
 */

const colors = {
  ink: '#151217',
  muted: '#6b6167',
  gold: '#a5803f',
  line: '#d9d2c8',
  fire: '#8d1724',
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingBottom: 48,
    paddingHorizontal: 40,
    fontSize: 9.5,
    color: colors.ink,
    fontFamily: 'Helvetica',
    lineHeight: 1.5,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  brand: { fontSize: 20, letterSpacing: 3, color: colors.ink },
  brandSub: { fontSize: 8, letterSpacing: 3, color: colors.gold, marginTop: 3 },
  invoiceTitle: { fontSize: 14, color: colors.fire, textAlign: 'right' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  metaLabel: { color: colors.muted },
  rule: { height: 1, backgroundColor: colors.line, marginVertical: 16 },
  columns: { flexDirection: 'row', gap: 20 },
  column: { flex: 1 },
  sectionTitle: {
    fontSize: 8,
    letterSpacing: 2,
    color: colors.gold,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingBottom: 5,
    marginTop: 18,
    fontSize: 8,
    color: colors.muted,
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: colors.line,
    paddingVertical: 6,
  },
  colTitle: { flex: 4 },
  colFormat: { flex: 2 },
  colQty: { flex: 1, textAlign: 'center' },
  colPrice: { flex: 1.5, textAlign: 'right' },
  colTotal: { flex: 1.5, textAlign: 'right' },
  totals: { marginTop: 12, alignSelf: 'flex-end', width: 220 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  grandTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.gold,
    fontSize: 12,
    color: colors.fire,
  },
  footer: {
    position: 'absolute',
    bottom: 24,
    left: 40,
    right: 40,
    fontSize: 7.5,
    color: colors.muted,
    textAlign: 'center',
  },
  badge: {
    marginTop: 8,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 3,
    alignSelf: 'flex-start',
    fontSize: 8,
  },
});

export type InvoiceData = {
  orderNumber: string;
  createdAt: Date;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  wilaya: string;
  commune: string;
  address: string;
  instructions: string | null;
  items: { title: string; format: string; quantity: number; unitPrice: number; lineTotal: number }[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  amountPaid: number;
  currencySymbol: string;
  siteName: string;
  instagram: string;
  paymentInstructions: string;
};

const money = (value: number, symbol: string) =>
  `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value)} ${symbol}`;

const date = (value: Date) =>
  new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Algiers',
  }).format(value);

export function InvoiceDocument(data: InvoiceData) {
  const due = Math.max(0, data.total - data.amountPaid);

  return (
    <Document
      title={`Invoice ${data.orderNumber}`}
      author={data.siteName}
      subject={`Order ${data.orderNumber}`}
      creator={data.siteName}
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>AURORA BILLS</Text>
            <Text style={styles.brandSub}>أورورا بيليس</Text>
            <Text style={{ marginTop: 8, color: colors.muted }}>@{data.instagram.split('/').filter(Boolean).pop()}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.invoiceTitle}>INVOICE / FACTURE</Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Order: </Text>
              <Text>{data.orderNumber}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Date: </Text>
              <Text>{date(data.createdAt)}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Status: </Text>
              <Text>{data.status}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Payment: </Text>
              <Text>
                {data.paymentMethod} ({data.paymentStatus})
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.rule} />

        <View style={styles.columns}>
          <View style={styles.column}>
            <Text style={styles.sectionTitle}>Deliver to</Text>
            <Text>{data.customerName}</Text>
            <Text>{data.customerPhone}</Text>
            {data.customerEmail ? <Text>{data.customerEmail}</Text> : null}
            <Text>
              {data.wilaya} / {data.commune}
            </Text>
            <Text>{data.address}</Text>
            {data.instructions ? <Text style={{ color: colors.muted }}>{data.instructions}</Text> : null}
          </View>
          <View style={styles.column}>
            <Text style={styles.sectionTitle}>Seller</Text>
            <Text>{data.siteName}</Text>
            <Text>Algeria — الجزائر</Text>
            <Text>All amounts in Algerian Dinar (DZD).</Text>
          </View>
        </View>

        <View style={styles.tableHeader}>
          <Text style={styles.colTitle}>Book</Text>
          <Text style={styles.colFormat}>Format</Text>
          <Text style={styles.colQty}>Qty</Text>
          <Text style={styles.colPrice}>Unit</Text>
          <Text style={styles.colTotal}>Total</Text>
        </View>

        {data.items.map((item, index) => (
          <View key={`${item.title}-${index}`} style={styles.tableRow}>
            <Text style={styles.colTitle}>{item.title}</Text>
            <Text style={styles.colFormat}>{item.format}</Text>
            <Text style={styles.colQty}>{item.quantity}</Text>
            <Text style={styles.colPrice}>{money(item.unitPrice, data.currencySymbol)}</Text>
            <Text style={styles.colTotal}>{money(item.lineTotal, data.currencySymbol)}</Text>
          </View>
        ))}

        <View style={styles.totals}>
          <View style={styles.totalRow}>
            <Text style={styles.metaLabel}>Subtotal</Text>
            <Text>{money(data.subtotal, data.currencySymbol)}</Text>
          </View>
          {data.discount > 0 ? (
            <View style={styles.totalRow}>
              <Text style={styles.metaLabel}>Discount</Text>
              <Text>-{money(data.discount, data.currencySymbol)}</Text>
            </View>
          ) : null}
          <View style={styles.totalRow}>
            <Text style={styles.metaLabel}>Delivery</Text>
            <Text>{money(data.deliveryFee, data.currencySymbol)}</Text>
          </View>
          <View style={styles.grandTotal}>
            <Text>Total</Text>
            <Text>{money(data.total, data.currencySymbol)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.metaLabel}>Paid</Text>
            <Text>{money(data.amountPaid, data.currencySymbol)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.metaLabel}>Balance due</Text>
            <Text>{money(due, data.currencySymbol)}</Text>
          </View>
        </View>

        {data.paymentInstructions ? (
          <View style={{ marginTop: 18, padding: 10, backgroundColor: '#f6f2ea' }}>
            <Text style={styles.sectionTitle}>Payment instructions</Text>
            <Text>{data.paymentInstructions}</Text>
          </View>
        ) : null}

        <Text style={styles.footer}>
          {data.siteName} · Thank you for your order / شكرًا لطلبك · This invoice was generated
          automatically and keeps the prices valid at the time of purchase.
        </Text>
      </Page>
    </Document>
  );
}

export async function buildInvoicePdf(data: InvoiceData): Promise<Buffer> {
  return renderToBuffer(InvoiceDocument(data));
}
