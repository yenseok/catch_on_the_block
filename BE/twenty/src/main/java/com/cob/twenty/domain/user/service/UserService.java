package com.cob.twenty.domain.user.service;

import com.cob.twenty.domain.user.dto.UserSigninRequest;
import com.cob.twenty.domain.user.dto.UserLoginRequest;
import com.cob.twenty.domain.user.dto.UserResponse;
import com.cob.twenty.domain.user.entity.User;
import com.cob.twenty.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    @Transactional
    public UserResponse signin(UserSigninRequest request) {
        // 중복 검사
        if (userRepository.findByUsername(request.getUsername()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 사용 중인 사용자명입니다");
        }

        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 사용 중인 이메일입니다");
        }

        // 사용자 생성
        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .password(request.getPassword())
                .isActive(true)
                .build();

        User savedUser = userRepository.save(user);
        log.info("새로운 사용자 가입: username={}, email={}", savedUser.getUsername(), savedUser.getEmail());

        return UserResponse.fromEntity(savedUser);
    }

    @Transactional(readOnly = true)
    public UserResponse login(UserLoginRequest request) {
        // 사용자 조회
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "사용자명 또는 비밀번호가 올바르지 않습니다"));

        // 비밀번호 확인
        if (!user.getPassword().equals(request.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "사용자명 또는 비밀번호가 올바르지 않습니다");
        }

        // 활성 상태 확인
        if (!user.getIsActive()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "비활성화된 계정입니다");
        }

        log.info("사용자 로그인: username={}", user.getUsername());
        return UserResponse.fromEntity(user);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "사용자를 찾을 수 없습니다"));

        return UserResponse.fromEntity(user);
    }
}
