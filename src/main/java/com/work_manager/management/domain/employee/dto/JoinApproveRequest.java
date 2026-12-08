package com.work_manager.management.domain.employee.dto;

// 연동 요청 승인
//  employeeId 있음: 사장이 미리 만들어 둔 (연동 안 된) 프로필에 연결
//  employeeId 없음: 계정 이름으로 프로필을 새로 만들어 연결 (시급 = 매장 기본 시급)
public record JoinApproveRequest(Long employeeId) {}
