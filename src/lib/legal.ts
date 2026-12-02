import type { Locale } from '@/i18n/config';

/**
 * Static legal/help pages (FAQ, terms, privacy). Edited in code rather than in
 * the CMS because they change rarely and must not drift between languages.
 */

type Section = { heading: string; body: string[] };
type Faq = { question: string; answer: string };

export const faqContent: Record<Locale, { title: string; subtitle: string; items: Faq[]; note: string }> = {
  ar: {
    title: 'الأسئلة الشائعة',
    subtitle: 'كل ما تحتاج معرفته عن الطلب والتوصيل والدفع.',
    note: 'لم تجد إجابتك؟ راسلنا عبر صفحة الاتصال وسنرد عليك خلال 24 إلى 48 ساعة.',
    items: [
      {
        question: 'كيف أطلب كتابًا؟',
        answer:
          'اختر الكتاب من صفحة الكتب، أضفه إلى السلة، ثم انتقل إلى صفحة الدفع وأدخل الاسم ورقم الهاتف والولاية والبلدية. لا تحتاج إلى إنشاء حساب.',
      },
      {
        question: 'ما هي الولايات التي تصل إليها الطلبات؟',
        answer:
          'نوصّل إلى الولايات الـ58 كاملة عبر شركات التوصيل المحلية. يُحسب سعر التوصيل تلقائيًا حسب الولاية وطريقة الاستلام (المنزل أو مكتب التوصيل).',
      },
      {
        question: 'كم يستغرق التوصيل؟',
        answer:
          'من يومين إلى أربعة أيام عمل في الشمال والوسط، وقد تصل إلى ستة أيام في الولايات الجنوبية. تصلك رسالة أو مكالمة لتأكيد الطلب قبل الشحن.',
      },
      {
        question: 'ما طرق الدفع المتاحة؟',
        answer:
          'الدفع عند الاستلام، أو التحويل البنكي/البريدي مع إرسال وصل التحويل. تعليمات كل طريقة تظهر في صفحة إتمام الطلب.',
      },
      {
        question: 'كيف أتابع طلبي؟',
        answer:
          'بعد تأكيد الطلب تحصل على رقم طلب ورابط تتبّع خاص. احفظ الرابط، فهو الطريقة الوحيدة لعرض حالة طلبك دون حساب.',
      },
      {
        question: 'هل تتوفر نسخ رقمية؟',
        answer:
          'بعض العناوين متوفرة بصيغة PDF أو EPUB. تظهر الصيغة المتاحة في صفحة الكتاب مع سعرها المنفصل.',
      },
      {
        question: 'هل يمكنني تغيير الطلب أو إلغاؤه؟',
        answer:
          'يمكن التعديل أو الإلغاء قبل شحن الطلب. اتصل بنا برقم الطلب، ونحرّر المخزون المحجوز فورًا عند الإلغاء.',
      },
      {
        question: 'كيف أعرف أن التقييمات حقيقية؟',
        answer:
          'التقييمات تُنشر بعد مراجعتها، ونضع علامة «شراء موثّق» فقط على التقييمات المرفقة برقم طلب وهاتف مطابقين.',
      },
    ],
  },
  fr: {
    title: 'Questions fréquentes',
    subtitle: 'Tout savoir sur la commande, la livraison et le paiement.',
    note: 'Vous ne trouvez pas votre réponse ? Écrivez-nous via la page contact, nous répondons sous 24 à 48 heures.',
    items: [
      {
        question: 'Comment commander un livre ?',
        answer:
          'Choisissez un titre dans la boutique, ajoutez-le au panier, puis renseignez votre nom, téléphone, wilaya et commune. Aucun compte n’est nécessaire.',
      },
      {
        question: 'Où livrez-vous ?',
        answer:
          'Nous livrons dans les 58 wilayas via des transporteurs locaux. Les frais sont calculés automatiquement selon la wilaya et le mode de retrait (domicile ou bureau).',
      },
      {
        question: 'Quel est le délai de livraison ?',
        answer:
          'Deux à quatre jours ouvrés au nord et au centre, jusqu’à six jours dans le sud. Nous vous appelons pour confirmer avant l’expédition.',
      },
      {
        question: 'Quels moyens de paiement acceptez-vous ?',
        answer:
          'Paiement à la livraison, virement bancaire ou postal avec envoi du reçu. Les instructions apparaissent lors de la commande.',
      },
      {
        question: 'Comment suivre ma commande ?',
        answer:
          'Vous recevez un numéro de commande et un lien de suivi privé. Conservez-le : c’est le seul moyen de consulter votre commande sans compte.',
      },
      {
        question: 'Proposez-vous des versions numériques ?',
        answer:
          'Certains titres existent en PDF ou EPUB. La version disponible et son prix figurent sur la page du livre.',
      },
      {
        question: 'Puis-je modifier ou annuler une commande ?',
        answer:
          'Oui, avant l’expédition. Contactez-nous avec votre numéro de commande ; le stock réservé est libéré immédiatement.',
      },
      {
        question: 'Les avis sont-ils authentiques ?',
        answer:
          'Les avis sont publiés après modération. Le badge « achat vérifié » n’est attribué qu’aux avis accompagnés d’un numéro de commande et d’un téléphone correspondants.',
      },
    ],
  },
  en: {
    title: 'Frequently asked questions',
    subtitle: 'Everything about ordering, delivery and payment.',
    note: 'Still stuck? Use the contact page — we reply within 24 to 48 hours.',
    items: [
      {
        question: 'How do I order a book?',
        answer:
          'Pick a title from the shop, add it to the cart, then fill in your name, phone, wilaya and commune at checkout. No account needed.',
      },
      {
        question: 'Where do you deliver?',
        answer:
          'We deliver to all 58 wilayas through local carriers. The fee is calculated from your wilaya and whether you choose home or desk delivery.',
      },
      {
        question: 'How long does delivery take?',
        answer:
          'Two to four working days in the north and centre, up to six days in the south. We call to confirm before shipping.',
      },
      {
        question: 'Which payment methods are available?',
        answer:
          'Cash on delivery, or bank/postal transfer with a receipt. Instructions for each method are shown at checkout.',
      },
      {
        question: 'How do I track my order?',
        answer:
          'Every order returns a number and a private tracking link. Keep that link — it is the only way to view the order without an account.',
      },
      {
        question: 'Are digital editions available?',
        answer:
          'Selected titles ship as PDF or EPUB; the available format and its price appear on the book page.',
      },
      {
        question: 'Can I change or cancel an order?',
        answer:
          'Yes, before it ships. Contact us with your order number — reserved stock is released immediately on cancellation.',
      },
      {
        question: 'Are the reviews authentic?',
        answer:
          'Reviews are moderated before publication. The “verified purchase” badge is only shown when an order number and matching phone are supplied.',
      },
    ],
  },
};

export const termsContent: Record<Locale, { title: string; subtitle: string; sections: Section[] }> = {
  ar: {
    title: 'شروط البيع والاستخدام',
    subtitle: 'آخر تحديث: كانون الأول 2026',
    sections: [
      {
        heading: '1. نطاق الخدمة',
        body: [
          'يوفّر هذا الموقع بيع الكتب الورقية والرقمية الصادرة عن الكاتبة، مع التوصيل داخل الجزائر عبر شركات توصيل متعاقدة.',
          'استخدامك للموقع يعني موافقتك على هذه الشروط. إن لم توافق عليها، يُرجى التوقف عن استخدام خدمة الشراء.',
        ],
      },
      {
        heading: '2. المعلومات والأسعار',
        body: [
          'نحرص على دقة الأوصاف والأسعار والتوفّر، لكن قد تحدث أخطاء. عند اكتشاف خطأ سعري واضح نبلغك قبل الشحن ونمنحك خيار الإلغاء الكامل دون أي رسوم.',
          'الأسعار معروضة بالدينار الجزائري وتشمل سعر الكتاب دون رسوم التوصيل، التي تُحسب وتُعرض بوضوح قبل تأكيد الطلب.',
        ],
      },
      {
        heading: '3. الطلب والتأكيد',
        body: [
          'يُعدّ الطلب مقبولًا بعد تأكيده هاتفيًا أو عبر البريد. نحتفظ بحق إلغاء طلب في حال عدم إمكانية التواصل، أو وجود شك في بيانات الإرسال، أو نفاد المخزون.',
          'يُحجز المخزون عند إنشاء الطلب، ويُحرَّر تلقائيًا عند الإلغاء.',
        ],
      },
      {
        heading: '4. التوصيل والاستلام',
        body: [
          'يتم التوصيل إلى العنوان المذكور في الطلب. تأكد من صحة رقم الهاتف والعنوان؛ فالتعذّر في التسليم قد يؤخر الطلب أو يرجعه إلى المستودع.',
          'يجب فحص الطرد عند الاستلام. أي عيب ظاهر في التغليف يُبلَّغ عنه فورًا لشركة التوصيل ويكون استبدال الكتاب مجانيًا.',
        ],
      },
      {
        heading: '5. الإرجاع والاستبدال',
        body: [
          'يمكن إرجاع الكتاب الورقي خلال 7 أيام من الاستلام إذا كان بحالته الأصلية وغير مقروء، مع إثبات الطلب. تتحمّل رسوم الإرجاع إلا في حال كان الخطأ من جهتنا.',
          'النسخ الرقمية غير قابلة للإرجاع بعد تسليم رابط التنزيل، وفق طبيعتها.',
        ],
      },
      {
        heading: '6. حقوق الملكية',
        body: [
          'جميع النصوص والأغلفة والصور على الموقع محمية بحقوق المؤلف ولا يجوز نسخها أو إعادة نشرها دون إذن كتابي.',
          'شراء النسخة الرقمية يمنح ترخيصًا شخصيًا للقراءة فقط، وليس حق إعادة التوزيع.',
        ],
      },
    ],
  },
  fr: {
    title: 'Conditions de vente et d’utilisation',
    subtitle: 'Dernière mise à jour : décembre 2026',
    sections: [
      {
        heading: '1. Portée du service',
        body: [
          'Ce site vend les ouvrages papier et numériques de l’auteure, livrés en Algérie via des transporteurs partenaires.',
          'En passant commande, vous acceptez les présentes conditions. Si vous ne les acceptez pas, veuillez ne pas utiliser le service.',
        ],
      },
      {
        heading: '2. Informations et prix',
        body: [
          'Nous veillons à l’exactitude des descriptions, des prix et de la disponibilité, mais des erreurs peuvent survenir. En cas d’erreur de prix manifeste, nous vous informons avant expédition et vous pouvez annuler sans frais.',
          'Les prix sont affichés en dinars algériens et n’incluent pas les frais de livraison, indiqués clairement avant la validation.',
        ],
      },
      {
        heading: '3. Commande et confirmation',
        body: [
          'Une commande est acceptée après confirmation téléphonique ou par e-mail. Nous pouvons annuler une commande en cas d’informations incomplètes, de doute sur la livraison ou de rupture de stock.',
          'Le stock est réservé dès la commande et libéré automatiquement en cas d’annulation.',
        ],
      },
      {
        heading: '4. Livraison et réception',
        body: [
          'La livraison s’effectue à l’adresse indiquée. Vérifiez votre numéro de téléphone : une adresse injoignable peut retarder ou retourner le colis.',
          'Inspectez le colis à la réception. Tout dommage visible doit être signalé au transporteur ; le remplacement du livre est alors gratuit.',
        ],
      },
      {
        heading: '5. Retours et échanges',
        body: [
          'Un livre papier peut être retourné dans les 7 jours suivant la réception, en état neuf et non lu, preuve de commande à l’appui. Les frais de retour sont à votre charge, sauf erreur de notre part.',
          'Les éditions numériques ne sont pas remboursables après l’envoi du lien de téléchargement.',
        ],
      },
      {
        heading: '6. Propriété intellectuelle',
        body: [
          'Les textes, couvertures et images du site sont protégés par le droit d’auteur et ne peuvent être reproduits sans autorisation écrite.',
          'L’achat d’une édition numérique accorde une licence personnelle de lecture, sans droit de redistribution.',
        ],
      },
    ],
  },
  en: {
    title: 'Terms of sale and use',
    subtitle: 'Last updated: December 2026',
    sections: [
      {
        heading: '1. Scope',
        body: [
          'This site sells the author’s print and digital books, delivered within Algeria through partner carriers.',
          'Placing an order means you accept these terms. If you do not, please do not use the ordering service.',
        ],
      },
      {
        heading: '2. Information and pricing',
        body: [
          'We work to keep descriptions, prices and availability accurate, but mistakes happen. If an obvious pricing error is found we contact you before shipping and you may cancel at no cost.',
          'Prices are shown in Algerian dinars and exclude delivery fees, which are calculated and shown before you confirm.',
        ],
      },
      {
        heading: '3. Orders and confirmation',
        body: [
          'An order is accepted after confirmation by phone or email. We may cancel an order when contact fails, delivery details look unreliable, or stock runs out.',
          'Stock is reserved when the order is created and released automatically if it is cancelled.',
        ],
      },
      {
        heading: '4. Delivery and receipt',
        body: [
          'Delivery goes to the address given in the order. Please double-check your phone number — an unreachable recipient can delay or return the parcel.',
          'Inspect the parcel on arrival. Any visible damage must be reported to the carrier; replacement of the book is then free.',
        ],
      },
      {
        heading: '5. Returns and exchanges',
        body: [
          'A print book may be returned within 7 days of receipt if it is unread and in original condition, with proof of order. Return shipping is yours unless the mistake was ours.',
          'Digital editions are non-refundable once the download link has been delivered.',
        ],
      },
      {
        heading: '6. Intellectual property',
        body: [
          'All text, covers and images on the site are protected by copyright and may not be reproduced without written permission.',
          'Buying a digital edition grants a personal licence to read it, not a right to redistribute it.',
        ],
      },
    ],
  },
};

export const privacyContent: Record<Locale, { title: string; subtitle: string; sections: Section[] }> = {
  ar: {
    title: 'سياسة الخصوصية',
    subtitle: 'آخر تحديث: كانون الأول 2026',
    sections: [
      {
        heading: '1. البيانات التي نجمعها',
        body: [
          'عند إتمام الطلب نجمع: الاسم، رقم الهاتف، البريد الإلكتروني (اختياري)، الولاية، البلدية، والعنوان. ولا نطلب أي بيانات بنكية عبر الموقع.',
          'نجمع كذلك بيانات تقنية محدودة (اللغة، صفحات الزيارة) لتحسين الخدمة، وبيانات الاشتراك في النشرة البريدية إن وافقت عليها.',
        ],
      },
      {
        heading: '2. لماذا نحتفظ بها',
        body: [
          'نستخدم بياناتك لتنفيذ الطلب وتوصيله، والتواصل معك بشأنه، وإصدار الفواتير، ومعالجة الإرجاع أو الشكاوى.',
          'قد نستخدم بريدك لإبلاغك بالإصدارات الجديدة فقط إذا اشتركت في النشرة، ويمكنك إلغاء الاشتراك في أي وقت.',
        ],
      },
      {
        heading: '3. من يطّلع عليها',
        body: [
          'تُشارك بيانات التوصيل (الاسم، الهاتف، العنوان) مع شركة التوصيل المعنية فقط، وبالحد اللازم لإتمام التسليم.',
          'لا نبيع بياناتك ولا نشاركها لأغراض تسويقية مع أي طرف ثالث.',
        ],
      },
      {
        heading: '4. مدة الاحتفاظ',
        body: [
          'نحتفظ بسجلات الطلبات للمدة اللازمة للمحاسبة وخدمة ما بعد البيع، ثم نحذف البيانات الشخصية غير الضرورية أو نجعلها مجهولة.',
        ],
      },
      {
        heading: '5. الأمان',
        body: [
          'كلمات المرور الإدارية مخزّنة بتجزئة scrypt، والجلسات محمية بكوكيز HttpOnly. الوصول إلى البيانات مقيّد بحسابات الإدارة المسجّلة ويُسجَّل في سجل تدقيق.',
        ],
      },
      {
        heading: '6. حقوقك',
        body: [
          'يمكنك طلب الاطلاع على بياناتك أو تصحيحها أو حذفها، وإلغاء الاشتراك في النشرة، عبر صفحة الاتصال. نستجيب عادةً خلال 30 يومًا.',
        ],
      },
    ],
  },
  fr: {
    title: 'Politique de confidentialité',
    subtitle: 'Dernière mise à jour : décembre 2026',
    sections: [
      {
        heading: '1. Données collectées',
        body: [
          'Lors d’une commande, nous collectons : nom, téléphone, e-mail (facultatif), wilaya, commune et adresse. Aucune donnée bancaire n’est demandée sur le site.',
          'Nous collectons aussi des données techniques limitées (langue, pages consultées) pour améliorer le service, et votre e-mail si vous vous abonnez à la newsletter.',
        ],
      },
      {
        heading: '2. Finalités',
        body: [
          'Vos données servent à traiter et livrer la commande, communiquer avec vous, établir les factures et gérer retours ou réclamations.',
          'Votre e-mail ne sert à annoncer les nouveautés que si vous êtes abonné ; le désabonnement est possible à tout moment.',
        ],
      },
      {
        heading: '3. Destinataires',
        body: [
          'Les informations de livraison (nom, téléphone, adresse) sont transmises uniquement au transporteur concerné, pour la seule finalité de livraison.',
          'Nous ne vendons ni ne partageons vos données à des fins marketing.',
        ],
      },
      {
        heading: '4. Durée de conservation',
        body: [
          'Les historiques de commandes sont conservés le temps nécessaire à la comptabilité et au service après-vente, puis les données non nécessaires sont supprimées ou anonymisées.',
        ],
      },
      {
        heading: '5. Sécurité',
        body: [
          'Les mots de passe administrateurs sont hachés avec scrypt et les sessions protégées par des cookies HttpOnly. L’accès aux données est réservé aux comptes autorisés et journalisé.',
        ],
      },
      {
        heading: '6. Vos droits',
        body: [
          'Vous pouvez demander l’accès, la rectification ou la suppression de vos données, et vous désabonner, via la page contact. Nous répondons généralement sous 30 jours.',
        ],
      },
    ],
  },
  en: {
    title: 'Privacy policy',
    subtitle: 'Last updated: December 2026',
    sections: [
      {
        heading: '1. What we collect',
        body: [
          'When you order we collect your name, phone number, email (optional), wilaya, commune and address. We never ask for card or bank details on this site.',
          'We also collect limited technical data (language, pages visited) to improve the service, and your email if you subscribe to the newsletter.',
        ],
      },
      {
        heading: '2. Why we keep it',
        body: [
          'Your data is used to process and deliver the order, contact you about it, issue invoices and handle returns or complaints.',
          'We email you about new releases only if you subscribed; you can unsubscribe at any time.',
        ],
      },
      {
        heading: '3. Who sees it',
        body: [
          'Delivery details (name, phone, address) are shared with the relevant carrier only, and only to complete the delivery.',
          'We do not sell your data or share it for marketing purposes.',
        ],
      },
      {
        heading: '4. Retention',
        body: [
          'Order records are kept for as long as accounting and after-sales service require, after which unnecessary personal data is deleted or anonymised.',
        ],
      },
      {
        heading: '5. Security',
        body: [
          'Administrator passwords are hashed with scrypt and sessions use HttpOnly cookies. Data access is restricted to authorised admin accounts and written to an audit log.',
        ],
      },
      {
        heading: '6. Your rights',
        body: [
          'You may request access to, correction of, or deletion of your data, and unsubscribe from emails, through the contact page. We usually respond within 30 days.',
        ],
      },
    ],
  },
};
