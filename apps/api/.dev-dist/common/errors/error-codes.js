"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ERROR_REGISTRY = exports.HL_CODE_MAP = exports.ErrorCode = void 0;
// apps/api/src/common/errors/error-codes.ts
/**
 * HeyLane Unified Error Code Registry
 * Preserves exact legacy string keys while introducing standardized HL codes and registry metadata.
 */
exports.ErrorCode = {
    VALIDATION_FAILED: 'VALIDATION_FAILED',
    AUTH_INVALID_CREDENTIALS: 'AUTH_INVALID_CREDENTIALS',
    AUTH_TOKEN_INVALID: 'AUTH_TOKEN_INVALID',
    AUTH_SESSION_REVOKED: 'AUTH_SESSION_REVOKED',
    AUTH_REFRESH_REUSE_DETECTED: 'AUTH_REFRESH_REUSE_DETECTED',
    AUTH_FORBIDDEN: 'AUTH_FORBIDDEN',
    TENANT_MEMBERSHIP_REQUIRED: 'TENANT_MEMBERSHIP_REQUIRED',
    RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
    IDEMPOTENCY_KEY_REQUIRED: 'IDEMPOTENCY_KEY_REQUIRED',
    IDEMPOTENCY_KEY_CONFLICT: 'IDEMPOTENCY_KEY_CONFLICT',
    IDEMPOTENCY_KEY_IN_PROGRESS: 'IDEMPOTENCY_KEY_IN_PROGRESS',
    INTERNAL_ERROR: 'INTERNAL_ERROR',
    PRICE_CHANGED: 'PRICE_CHANGED',
    SOLD_OUT: 'SOLD_OUT',
    INSUFFICIENT_STOCK: 'INSUFFICIENT_STOCK',
    INSUFFICIENT_POINTS: 'INSUFFICIENT_POINTS',
    RESTRICTION_FAILED: 'RESTRICTION_FAILED',
    QUOTE_INVALID: 'QUOTE_INVALID',
    PAYMENT_REQUIRED: 'PAYMENT_REQUIRED',
    PAYMENT_FAILED: 'PAYMENT_FAILED',
    PAYMENT_SIGNATURE_INVALID: 'PAYMENT_SIGNATURE_INVALID',
    REFUND_FAILED: 'REFUND_FAILED',
    // Standardized HL Namespaced Codes
    HL_AUTH_001: 'HL-AUTH-001',
    HL_AUTH_002: 'HL-AUTH-002',
    HL_AUTH_003: 'HL-AUTH-003',
    HL_AUTH_004: 'HL-AUTH-004',
    HL_AUTH_005: 'HL-AUTH-005',
    HL_AUTH_006: 'HL-AUTH-006',
    HL_SEC_001: 'HL-SEC-001',
    HL_PTS_001: 'HL-PTS-001',
    HL_PTS_002: 'HL-PTS-002',
    HL_QR_001: 'HL-QR-001',
    HL_QR_002: 'HL-QR-002',
    HL_QR_003: 'HL-QR-003',
    HL_BOOK_001: 'HL-BOOK-001',
    HL_PAY_001: 'HL-PAY-001',
    HL_SYS_001: 'HL-SYS-001',
    HL_SYS_002: 'HL-SYS-002',
    HL_SYS_003: 'HL-SYS-003',
};
exports.HL_CODE_MAP = {
    AUTH_INVALID_CREDENTIALS: 'HL-AUTH-001',
    AUTH_TOKEN_INVALID: 'HL-AUTH-002',
    AUTH_SESSION_REVOKED: 'HL-AUTH-003',
    AUTH_REFRESH_REUSE_DETECTED: 'HL-AUTH-003',
    AUTH_FORBIDDEN: 'HL-AUTH-006',
    TENANT_MEMBERSHIP_REQUIRED: 'HL-SEC-001',
    INSUFFICIENT_POINTS: 'HL-PTS-001',
    INTERNAL_ERROR: 'HL-SYS-001',
    PAYMENT_FAILED: 'HL-PAY-001',
    SOLD_OUT: 'HL-BOOK-001',
    PRICE_CHANGED: 'HL-BOOK-002',
};
exports.ERROR_REGISTRY = {
    'HL-AUTH-001': {
        message: {
            en: 'Please sign in to continue.',
            hi: 'कृपया जारी रखने के लिए लॉगिन करें।',
            or: 'ଦୟାକରି ଆଗକୁ ବଢ଼ିବା ପାଇଁ ଲଗଇନ୍ କରନ୍ତୁ।',
        },
        retryable: false,
    },
    'HL-AUTH-002': {
        message: {
            en: 'Your session has expired. Reconnecting...',
            hi: 'आपका सत्र समाप्त हो गया है। पुन: कनेक्ट हो रहा है...',
            or: 'ଆପଣଙ୍କ ସେସନ୍ ସମାପ୍ତ ହୋଇଛି। ପୁନଃ ସଂଯୋଗ ହେଉଛି...',
        },
        retryable: true,
    },
    'HL-AUTH-003': {
        message: {
            en: 'Session revoked. Please login again.',
            hi: 'सत्र रद्द कर दिया गया। कृपया पुन: लॉगिन करें।',
            or: 'ସେସନ୍ ବାତିଲ ହୋଇଛି। ପୁନର୍ବାର ଲଗଇନ୍ କରନ୍ତୁ।',
        },
        retryable: false,
    },
    'HL-AUTH-004': {
        message: {
            en: 'Invalid or expired OTP. Please check and try again.',
            hi: 'अमान्य या समाप्त ओटीपी। कृपया पुन: प्रयास करें।',
            or: 'ଭୁଲ୍ କିମ୍ବା ସମୟ ସମାପ୍ତ OTP। ଦୟାକରି ଯାଞ୍ଚ କରି ପୁନଃ ଚେଷ୍ଟା କରନ୍ତୁ।',
        },
        retryable: true,
    },
    'HL-AUTH-005': {
        message: {
            en: 'Too many OTP requests. Please wait 10 minutes.',
            hi: 'बहुत अधिक ओटीपी अनुरोध। कृपया 10 मिनट प्रतीक्षा करें।',
            or: 'ବହୁତ ଅଧିକ OTP ଅନୁରୋଧ। ଦୟାକରି 10 ମିନିଟ୍ ଅପେକ୍ଷା କରନ୍ତୁ।',
        },
        retryable: false,
    },
    'HL-AUTH-006': {
        message: {
            en: 'You do not have permission to access this feature.',
            hi: 'आपके पास इस सुविधा तक पहुँचने की अनुमति नहीं है।',
            or: 'ଏହି ସୁବିଧା ବ୍ୟବହାର କରିବାକୁ ଆପଣଙ୍କ ପାଖରେ ଅନୁମତି ନାହିଁ।',
        },
        retryable: false,
    },
    'HL-SEC-001': {
        message: {
            en: 'Access denied. Resource does not belong to your store.',
            hi: 'पहुंच अस्वीकृत। यह संसाधन आपके स्टोर का नहीं है।',
            or: 'ପ୍ରବେଶ ଅନୁମତି ନାହିଁ। ଏହି ତଥ୍ୟ ଆପଣଙ୍କ ଷ୍ଟୋରର ନୁହେଁ।',
        },
        retryable: false,
    },
    'HL-PTS-001': {
        message: {
            en: 'You do not have enough points to claim this pass.',
            hi: 'इस पास को रिडीम करने के लिए आपके पास पर्याप्त अंक नहीं हैं।',
            or: 'ଏହି ପାସ୍ ପାଇବା ପାଇଁ ଆପଣଙ୍କ ପାଖରେ ଯଥେଷ୍ଟ ପଏଣ୍ଟ ନାହିଁ।',
        },
        retryable: false,
    },
    'HL-PTS-002': {
        message: {
            en: 'Pass exchange already in progress. Please check your passes.',
            hi: 'पास एक्सचेंज पहले से प्रगति पर है। कृपया अपने पास देखें।',
            or: 'ପାସ୍ ବିନିମୟ ପ୍ରକ୍ରିୟା ଚାଲୁଅଛି। ଦୟାକରି ଆପଣଙ୍କ ପାସ୍ ଯାଞ୍ଚ କରନ୍ତୁ।',
        },
        retryable: false,
    },
    'HL-QR-001': {
        message: {
            en: 'Invalid HeyLane QR code.',
            hi: 'अमान्य हेलेन क्यूआर कोड।',
            or: 'ଅମାନ୍ୟ HeyLane QR କୋଡ୍।',
        },
        retryable: false,
    },
    'HL-QR-002': {
        message: {
            en: 'This QR code has expired. Please ask for the latest code.',
            hi: 'यह क्यूआर कोड समाप्त हो गया है। कृपया नया कोड मांगें।',
            or: 'ଏହି QR କୋଡ୍‌ର ସମୟ ସମାପ୍ତ ହୋଇଛି। ଦୟାକରି ନୂତନ କୋଡ୍ ମାଗନ୍ତୁ।',
        },
        retryable: false,
    },
    'HL-QR-003': {
        message: {
            en: 'You have already checked in here today.',
            hi: 'आप आज पहले ही यहाँ चेक-इन कर चुके हैं।',
            or: 'ଆପଣ ଆଜି ପୂର୍ବରୁ ଏଠାରେ ଚେକ୍-ଇନ୍ କରିସାରିଛନ୍ତି।',
        },
        retryable: false,
    },
    'HL-BOOK-001': {
        message: {
            en: 'This room was just booked by another guest. Please select another.',
            hi: 'यह कमरा किसी अन्य अतिथि द्वारा बुक कर लिया गया है।',
            or: 'ଏହି ରୁମ୍ ଅନ୍ୟ ଜଣେ ଗ୍ରାହକ ବୁକ୍ କରିସାରିଛନ୍ତି। ଅନ୍ୟ ଏକ ଚୟନ କରନ୍ତୁ।',
        },
        retryable: false,
    },
    'HL-PAY-001': {
        message: {
            en: 'Payment gateway temporarily unreachable. Please retry.',
            hi: 'पेमेंट गेटवे अस्थायी रूप से अनुपलब्ध है। कृपया पुन: प्रयास करें।',
            or: 'ପେମେଣ୍ଟ ଗେଟୱେ ଅସ୍ଥାୟୀ ଭାବରେ ଉପଲବ୍ଧ ନାହିଁ। ପୁନଃ ଚେଷ୍ଟା କରନ୍ତୁ।',
        },
        retryable: true,
    },
    'HL-SYS-001': {
        message: {
            en: 'An unexpected error occurred. Please try again.',
            hi: 'एक अप्रत्याशित त्रुटि हुई। कृपया पुन: प्रयास करें।',
            or: 'ଏକ ଅପ୍ରତ୍ୟାଶିତ ତ୍ରୁଟି ଘଟିଛି। ଦୟାକରି ପୁନଃ ଚେଷ୍ଟା କରନ୍ତୁ।',
        },
        retryable: true,
    },
    'HL-SYS-002': {
        message: {
            en: 'Server busy. Please try again in a few moments.',
            hi: 'सर्वर व्यस्त है। कृपया कुछ क्षणों में पुनः प्रयास करें।',
            or: 'ସର୍ଭର ବ୍ୟସ୍ତ ଅଛି। ଦୟାକରି କିଛି ସମୟ ପରେ ପୁନଃ ଚେଷ୍ଟା କରନ୍ତୁ।',
        },
        retryable: true,
    },
};
//# sourceMappingURL=error-codes.js.map