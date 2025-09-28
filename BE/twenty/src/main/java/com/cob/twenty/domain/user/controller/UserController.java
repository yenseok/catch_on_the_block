package com.cob.twenty.domain.user.controller;

import com.cob.twenty.common.response.ApiResponse;
import com.cob.twenty.domain.user.dto.UserSigninRequest;
import com.cob.twenty.domain.user.dto.UserLoginRequest;
import com.cob.twenty.domain.user.dto.UserResponse;
import com.cob.twenty.domain.user.service.UserService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@Slf4j
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

  @GetMapping("/me")
  public ResponseEntity<ApiResponse<UserResponse>>
  getCurrentUser(HttpSession session) {
    Long userId = (Long) session.getAttribute("userId");
    if (userId == null) {
      return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
        .body(ApiResponse.error("로그인이 필요합니다."));
    }

    UserResponse user = userService.getUserById(userId);
    return ResponseEntity.ok(ApiResponse.success("사용자 정보", user));
  }


    /** 회원가입 */
    @PostMapping("/signin")
    public ResponseEntity<ApiResponse<UserResponse>> signin(@Valid @RequestBody UserSigninRequest request) {
        try {
            UserResponse userResponse = userService.signin(request);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(ApiResponse.success("회원가입이 완료되었습니다.", userResponse));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(ApiResponse.error(e.getReason()));
        } catch (Exception e) {
            log.error("회원가입 중 오류 발생", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("회원가입 처리 중 오류가 발생했습니다."));
        }
    }

    /** 로그인 */
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<UserResponse>> login(@Valid @RequestBody UserLoginRequest request,
                                                          HttpSession session) {
        try {
            UserResponse userResponse = userService.login(request);

            // 세션에 사용자 정보 저장
            session.setAttribute("userId", userResponse.getId());
            session.setAttribute("username", userResponse.getUsername());
            session.setMaxInactiveInterval(3600); // 1시간

            log.info("사용자 로그인 성공: username={}, sessionId={}",
                    userResponse.getUsername(), session.getId());

            return ResponseEntity.ok()
                    .header("X-Session-Id", session.getId())
                    .body(ApiResponse.success("로그인이 완료되었습니다.", userResponse));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(ApiResponse.error(e.getReason()));
        } catch (Exception e) {
            log.error("로그인 중 오류 발생", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("로그인 처리 중 오류가 발생했습니다."));
        }
    }

    /** 로그아웃 */
    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<String>> logout(HttpSession session) {
        try {
            String username = (String) session.getAttribute("username");
            String sessionId = session.getId();

            // 세션 무효화
            session.invalidate();

            log.info("사용자 로그아웃: username={}, sessionId={}", username, sessionId);

            return ResponseEntity.ok(ApiResponse.success("로그아웃이 완료되었습니다.", null));
        } catch (Exception e) {
            log.error("로그아웃 중 오류 발생", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("로그아웃 처리 중 오류가 발생했습니다."));
        }
    }
}
