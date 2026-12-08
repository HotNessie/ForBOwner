// 서버 ApiResponse의 에러 메시지 추출 (없으면 기본 문구)
export const errMsg = (e: unknown) =>
  (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? '요청에 실패했습니다.'
