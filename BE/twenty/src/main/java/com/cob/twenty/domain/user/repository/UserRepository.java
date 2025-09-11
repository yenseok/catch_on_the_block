package com.cob.twenty.domain.user.repository;

import com.cob.twenty.domain.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    // Repository methods go here
}
