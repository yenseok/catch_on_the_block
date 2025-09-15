package com.cob.twenty.common.animal.repository;

import com.cob.twenty.common.animal.entity.UserAnimal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserAnimalRepository extends JpaRepository<UserAnimal, Long> {

    // 특정 유저가 소유한 모든 동물 조회
    List<UserAnimal> findByUserId(Long userId);

    // 특정 유저가 가진 특정 동물 조회
    Optional<UserAnimal> findByUserIdAndId(Long userId, Long id);

    // NFT 여부로 필터링
    List<UserAnimal> findByIsNftTrue();
}
