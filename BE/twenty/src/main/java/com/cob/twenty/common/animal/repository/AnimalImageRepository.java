package com.cob.twenty.common.animal.repository;

import com.cob.twenty.common.animal.entity.AnimalImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AnimalImageRepository extends JpaRepository<AnimalImage, Long> {
}
