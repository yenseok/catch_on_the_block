package com.cob.twenty;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ContextConfiguration;

import com.cob.twenty.global.config.DotenvApplicationInitializer;

@SpringBootTest
@ContextConfiguration(initializers = DotenvApplicationInitializer.class)
class TwentyApplicationTests {

	@Test
	void contextLoads() {
	}

}
