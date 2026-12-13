/**
 * Dark ink + gold, matching the logo. Everything shares one radius (rounded-xl)
 * and one control height (set in AuthLayout) so the social buttons and the
 * email form read as a single stack rather than competing blocks.
 */
export const authAppearance = {
  variables: {
    colorPrimary: "#c8a24c",
    // Dark ink on the gold button: white on gold was hard to read.
    colorPrimaryForeground: "#161009",
    colorTextOnPrimaryBackground: "#161009",
    colorBackground: "#141019",
    colorText: "#f3ece4",
    colorTextSecondary: "rgba(243, 236, 228, 0.58)",
    colorInputBackground: "#0e0b13",
    colorInputText: "#f3ece4",
    colorDanger: "#e2879f",
    borderRadius: "0.75rem",
    fontSize: "14px",
  },
  elements: {
    rootBox: "w-full",
    cardBox:
      "w-full rounded-2xl border border-[#c8a24c]/28 shadow-[0_30px_70px_-24px_rgba(0,0,0,0.85)]",
    card: "w-full rounded-2xl bg-[#141019] px-7 py-8",

    header: "gap-1",
    headerTitle: "text-[#f3ece4] text-2xl font-semibold tracking-tight",
    headerSubtitle: "text-[rgba(243,236,228,0.55)] text-sm",

    socialButtons: "gap-2.5",
    socialButtonsBlockButton:
      "rounded-xl border border-[#c8a24c]/45 bg-white/[0.06] text-[#f3ece4] transition hover:border-[#c8a24c]/55 hover:bg-white/[0.08] normal-case",
    socialButtonsBlockButtonText: "font-medium text-[#f3ece4]",

    dividerLine: "bg-[#c8a24c]/18",
    dividerText:
      "text-[rgba(243,236,228,0.4)] text-[10px] uppercase tracking-[0.28em]",

    formFieldLabel:
      "text-[rgba(243,236,228,0.7)] text-[11px] font-semibold uppercase tracking-[0.16em]",
    formFieldInput:
      "rounded-xl border border-[#c8a24c]/22 bg-[#0e0b13] text-[#f3ece4] placeholder:text-[rgba(243,236,228,0.32)] focus:border-[#c8a24c]/70 focus:ring-0",
    formFieldInputShowPasswordButton:
      "text-[rgba(243,236,228,0.5)] hover:text-[#e4cd93]",

    formButtonPrimary:
      "rounded-xl border-0 bg-gradient-to-r from-[#d8b56a] to-[#c8a24c] !text-[#161009] font-semibold tracking-wide normal-case shadow-[0_12px_26px_-12px_rgba(200,162,76,0.85)] transition hover:brightness-108",

    footer: "bg-transparent",
    footerActionText: "text-[rgba(243,236,228,0.55)]",
    footerActionLink: "text-[#e4cd93] font-semibold hover:text-[#f6e3c4]",

    identityPreviewText: "text-[#f3ece4]",
    identityPreviewEditButton: "text-[#e4cd93]",
    formResendCodeLink: "text-[#e4cd93] font-semibold",
    otpCodeFieldInput:
      "rounded-xl border border-[#c8a24c]/25 bg-[#0e0b13] text-[#f3ece4]",

    alertText: "text-sm",
    formFieldSuccessText: "text-emerald-300",
    formFieldWarningText: "text-amber-300",
    formFieldErrorText: "text-[#e2879f]",
  },
} as const;

const commonMongolianLocalization = {
  dividerText: "эсвэл",
  formButtonPrimary: "Үргэлжлүүлэх",
  formFieldLabel__emailAddress: "Имэйл хаяг",
  formFieldLabel__password: "Нууц үг",
  formFieldLabel__firstName: "Нэр",
  formFieldLabel__lastName: "Овог",
  formFieldLabel__username: "Хэрэглэгчийн нэр",
  formFieldInputPlaceholder__emailAddress: "Имэйл хаягаа оруулна уу",
  formFieldInputPlaceholder__password: "Нууц үгээ оруулна уу",
  formFieldInputPlaceholder__firstName: "Нэр",
  formFieldInputPlaceholder__lastName: "Овог",
  formFieldInputPlaceholder__username: "Хэрэглэгчийн нэр",
  // Clerk interpolates the provider here. Hardcoding "Google" made every
  // social button say Google — a Facebook button would have read
  // "Google-ээр үргэлжлүүлэх".
  socialButtonsBlockButton: "{{provider|titleize}}-ээр үргэлжлүүлэх",
  formResendCodeLink: "Код дахин илгээх",
  badge__default: "Хөгжүүлэлтийн горим",
  // The sign-in form asks for "email or username" in one box; without these
  // two keys Clerk fell back to English under a Mongolian title.
  formFieldLabel__emailAddress_username: "Имэйл эсвэл хэрэглэгчийн нэр",
  formFieldInputPlaceholder__emailAddress_username:
    "Имэйл эсвэл хэрэглэгчийн нэрээ оруулна уу",
  formFieldLabel__confirmPassword: "Нууц үгээ давтах",
  formFieldInputPlaceholder__confirmPassword: "Нууц үгээ дахин оруулна уу",
  formFieldLabel__newPassword: "Шинэ нууц үг",
  formFieldLabel__phoneNumber: "Утасны дугаар",
  formFieldInputPlaceholder__phoneNumber: "Утасны дугаараа оруулна уу",
  formFieldAction__forgotPassword: "Нууц үгээ мартсан?",
  formFieldHintText__optional: "Заавал биш",
  backButton: "Буцах",
  lastAuthenticationStrategy: "Сүүлд ашигласан",
  unstable__errors: {
    form_identifier_not_found: "Ийм бүртгэл олдсонгүй.",
    form_password_incorrect: "Нууц үг буруу байна. Дахин оролдоно уу.",
    form_password_pwned:
      "Энэ нууц үг өөр сайтаас алдагдсан тул ашиглах боломжгүй. Өөр нууц үг сонгоно уу.",
    form_password_length_too_short: "Нууц үг хэт богино байна.",
    form_identifier_exists__email_address: "Энэ имэйл бүртгэлтэй байна.",
    form_identifier_exists__username: "Энэ хэрэглэгчийн нэр бүртгэлтэй байна.",
    form_param_format_invalid__email_address: "Имэйл хаяг буруу байна.",
    form_code_incorrect: "Код буруу байна.",
    not_allowed_access: "Энэ хаягаар нэвтрэх боломжгүй.",
  },
} as const;

export const mongolianLocalization = {
  ...commonMongolianLocalization,
  signUp: {
    start: {
      title: "Бүртгэл үүсгэх",
      subtitle: "Эхлэхийн тулд мэдээллээ бөглөнө үү.",
      actionText: "Бүртгэлтэй юу?",
      actionLink: "Нэвтрэх",
    },
    emailCode: {
      title: "Имэйлээ баталгаажуулна уу",
      subtitle: "Имэйл рүү илгээсэн баталгаажуулах кодоо оруулна уу.",
      formTitle: "Баталгаажуулах код",
      formSubtitle: "Таны имэйл рүү илгээсэн кодыг оруулна уу.",
      resendButton: "Код дахин илгээх",
    },
    continue: {
      title: "Бүртгэлээ үргэлжлүүлнэ үү",
      subtitle: "Үлдсэн мэдээллээ бөглөнө үү.",
    },
  },
  signIn: {
    start: {
      title: "Нэвтрэх",
      subtitle: "Бүртгэлдээ үргэлжлүүлэн нэвтэрнэ үү.",
      actionText: "Бүртгэлгүй юу?",
      actionLink: "Бүртгэл үүсгэх",
    },
    password: {
      title: "Нууц үгээ оруулна уу",
      subtitle: "Бүртгэл рүүгээ нэвтрэхийн тулд нууц үгээ оруулна уу.",
      actionLink: "Өөр аргаар нэвтрэх",
    },
    emailCode: {
      title: "Имэйлээ шалгана уу",
      subtitle: "Нэвтрэхийн тулд имэйл рүү илгээсэн кодоо оруулна уу.",
      formTitle: "Баталгаажуулах код",
      resendButton: "Код ирээгүй юу? Дахин илгээх",
    },
    emailLink: {
      title: "Имэйлээ шалгана уу",
      subtitle: "Имэйл рүү илгээсэн холбоосоор нэвтэрнэ үү.",
      formTitle: "Нэвтрэх холбоос",
      resendButton: "Холбоос ирээгүй юу? Дахин илгээх",
    },
    alternativeMethods: {
      title: "Өөр аргаар нэвтрэх",
      subtitle: "Нэвтрэх өөр аргаа сонгоно уу.",
      actionLink: "Тусламж авах",
      actionText: "Эдгээрийн аль нь ч болохгүй байна уу?",
      blockButton__emailCode: "{{identifier}} руу код илгээх",
      blockButton__emailLink: "{{identifier}} руу холбоос илгээх",
      blockButton__password: "Нууц үгээр нэвтрэх",
    },
    forgotPasswordAlternativeMethods: {
      title: "Нууц үгээ мартсан уу?",
      label__alternativeMethods: "Эсвэл өөр аргаар нэвтрэх:",
      blockButton__resetPassword: "Нууц үгээ сэргээх",
    },
    forgotPassword: {
      title: "Нууц үг сэргээх",
      subtitle: "Нууц үгээ сэргээхийн тулд имэйл рүү илгээсэн кодоо оруулна уу.",
      formTitle: "Сэргээх код",
      resendButton: "Код ирээгүй юу? Дахин илгээх",
    },
    resetPassword: {
      title: "Шинэ нууц үг",
      formButtonPrimary: "Нууц үг солих",
      successMessage: "Нууц үг солигдлоо. Нэвтэрч байна…",
    },
  },
} as const;
