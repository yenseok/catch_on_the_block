package com.cob.twenty.domain.user.repository;

import com.cob.twenty.domain.user.entity.User;
import
  org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;


@Repository
public interface UserRepository extends JpaRepository<User, Long> {

  Optional<User> findByWalletAddress(String walletAddress);

  Optional<User> findById(Long id);

  Optional<User> findByEmail(String email);

  Optional<User> findByUsername(String username);

  boolean existsByWalletAddress(String walletAddress);

  boolean existsByEmail(String email);

  boolean existsByUsername(String username);
}
